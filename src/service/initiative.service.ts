import type { Db } from '@/db/db.js';
import { InitiativeCharacteristicMissingError } from '@/errors/characters.errors.js';
import type { CharactersRepo } from '@/repository/characters.repo.js';
import type {
    InitiativeItemChanges,
    InitiativeRepo,
} from '@/repository/initiative.repo.js';

import { characteristicTalentBonus } from './characteristic-talents.js';
import type { InitiativeEventsService } from './initiative-events.service.js';
import {
    type RandomSource,
    byInitiative,
    orderCombatants,
} from './initiative-order.js';

export type InitiativeItem = {
    id: number;
    combatant: string;
    value: number;
    order: number;
};

/** NPCs added by hand: `quantity` of them, numbered when more than one. */
export type AddCombatantsInput = {
    name: string;
    initiative: number;
    agility: number;
    quantity?: number;
};

/** Either a name and/or a value, or a new position. */
export type InitiativeItemUpdate = {
    name?: string;
    value?: number;
    order?: number;
};

type Combatant = { combatant: string; value: number; agility: number };
type StoredCombatant = Combatant & { id: number; order: number };

const INITIATIVE = 'Iniziativa';
const AGILITY = 'Agilità';
/** Talent that adds 10 to the Initiative, per advance, for the initiative order only. */
const COMBAT_REFLEXES = 'Riflessi da Combattimento';

/**
 * The order follows the rulebook (p. 156): Initiative, then Agility, then an opposed
 * Agility test, then chance. Of the talents only Riflessi da Combattimento is used; the
 * optional random initiative is not.
 */
export function createInitiativeService(
    db: Db,
    initiativeRepo: InitiativeRepo,
    charactersRepo: CharactersRepo,
    initiativeEventsService: InitiativeEventsService,
    random: RandomSource = Math.random,
) {
    const toItem = ({
        id,
        combatant,
        value,
        order,
    }: StoredCombatant): InitiativeItem => ({ id, combatant, value, order });

    const retrieve = async (tx: Db = db): Promise<InitiativeItem[]> =>
        (await initiativeRepo.findAll(tx)).map(toItem);

    /** Rewrites the whole order, ids included. */
    const replaceAll = async (tx: Db, ordered: Combatant[]) => {
        await initiativeRepo.deleteAll(tx);
        await initiativeRepo.insert(
            ordered.map(({ combatant, value, agility }, order) => ({
                combatant,
                value,
                agility,
                order,
            })),
            tx,
        );
    };

    /** Saves the positions (and the changes of one item) that differ from the stored ones. */
    const saveOrder = async (
        tx: Db,
        ordered: StoredCombatant[],
        target?: { id: number; changes: InitiativeItemChanges },
    ) => {
        for (const [order, item] of ordered.entries()) {
            const changes: InitiativeItemChanges = {
                ...(item.id === target?.id ? target.changes : {}),
                ...(item.order !== order ? { order } : {}),
            };
            if (Object.keys(changes).length > 0) {
                await initiativeRepo.update(item.id, changes, tx);
            }
        }
    };

    const changed = <T>(result: T): T => {
        initiativeEventsService.emitChange();
        return result;
    };

    return {
        retrieve: () => retrieve(),
        /** A new combat with the active character of every user: NPCs are added later. */
        calculate: async (): Promise<InitiativeItem[]> => {
            const characters =
                await charactersRepo.findAllActiveWithCharacteristics();
            const combatants = characters.map((character): Combatant => {
                const talents = character.talents.map((t) => ({
                    name: t.specialization.talent.name,
                    advancement: t.advancement,
                }));
                const current = (name: string) => {
                    const found = character.characteristics.find(
                        (c) => c.characteristic.name === name,
                    );
                    if (!found) {
                        throw new InitiativeCharacteristicMissingError(
                            character.name,
                            name,
                        );
                    }
                    return (
                        found.value +
                        characteristicTalentBonus(name, talents) +
                        found.advancement
                    );
                };
                const combatReflexes = talents
                    .filter((t) => t.name === COMBAT_REFLEXES)
                    .reduce((sum, t) => sum + t.advancement, 0);
                return {
                    combatant: character.name,
                    value: current(INITIATIVE) + 10 * combatReflexes,
                    agility: current(AGILITY),
                };
            });
            const result = await db.transaction(async (tx) => {
                await replaceAll(tx, orderCombatants(combatants, random));
                return await retrieve(tx);
            });
            return changed(result);
        },
        /**
         * Adds NPCs to the current order. Ties among the combatants already there keep
         * their order; a tie involving a new one is settled again, for the whole group.
         */
        add: async (input: AddCombatantsInput): Promise<InitiativeItem[]> => {
            const quantity = input.quantity ?? 1;
            const added = Array.from(
                { length: quantity },
                (_, i): Combatant & { isNew: true } => ({
                    combatant:
                        quantity > 1 ? `${input.name} ${i + 1}` : input.name,
                    value: input.initiative,
                    agility: input.agility,
                    isNew: true,
                }),
            );
            const result = await db.transaction(async (tx) => {
                const existing = await initiativeRepo.findAll(tx);
                const ordered = orderCombatants<Combatant & { isNew?: true }>(
                    [...existing, ...added],
                    random,
                    (group) => group.some((c) => c.isNew),
                );
                await replaceAll(tx, ordered);
                return await retrieve(tx);
            });
            return changed(result);
        },
        /**
         * A new position moves the item there; a new value re-sorts the list, with no
         * test: the combatants tied with it keep their relative order.
         */
        update: async (id: number, update: InitiativeItemUpdate) => {
            const changes: InitiativeItemChanges = {
                ...(update.name !== undefined && { combatant: update.name }),
                ...(update.value !== undefined && { value: update.value }),
            };
            await db.transaction(async (tx) => {
                const items = await initiativeRepo.findAll(tx);
                const index = items.findIndex((item) => item.id === id);
                if (index === -1) {
                    return;
                }
                if (update.order !== undefined) {
                    const [moved] = items.splice(index, 1);
                    const target = Math.min(
                        Math.max(update.order, 0),
                        items.length,
                    );
                    items.splice(target, 0, moved!);
                    await saveOrder(tx, items, { id, changes });
                    return;
                }
                if (update.value !== undefined) {
                    items[index] = { ...items[index]!, value: update.value };
                    await saveOrder(tx, [...items].sort(byInitiative), {
                        id,
                        changes,
                    });
                    return;
                }
                if (Object.keys(changes).length > 0) {
                    await initiativeRepo.update(id, changes, tx);
                }
            });
            changed(undefined);
        },
        delete: async (): Promise<void> => {
            await initiativeRepo.deleteAll();
            changed(undefined);
        },
    };
}

export type InitiativeService = ReturnType<typeof createInitiativeService>;
