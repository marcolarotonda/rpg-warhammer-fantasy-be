import type { SpellKind } from '@/db/schema/spells.schema.js';
import {
    CharacterSpellNotFoundError,
    SpellAlreadyKnownError,
    SpellNotAccessibleError,
    SpellNotFoundError,
} from '@/errors/magic.errors.js';
import type { CharacterSpellsRepo } from '@/repository/character-spells.repo.js';
import type { CharactersRepo } from '@/repository/characters.repo.js';
import type { MagicRepo } from '@/repository/magic.repo.js';
import type { UsersRepo } from '@/repository/users.repo.js';

import { findActiveCharacterId } from './active-character.js';
import { characteristicTalentBonus } from './characteristic-talents.js';
import type { Prayer } from './faith.service.js';

/** A spell: the format of a prayer plus its Valore di Lancio. */
export type Spell = Prayer & { cn: number };

/** A lore of the character, with the spells it memorized of it. */
export type CharacterLore = {
    id: number;
    name: string;
    /** the lore's own rule */
    description: string;
    ingredients: string | null;
    /**
     * The Incanalare channelled: an ability specialization (the sheet has its
     * value when the character has it) and its Wind, null for the generic one.
     */
    wind: { specializationId: number; name: string | null };
    spells: Spell[];
};

/**
 * What Magia Minore, Magia Arcana and Magia del Caos give: the spells
 * memorized, grouped as the talents give access to them.
 */
export type Magic = {
    /** null without Magia Minore */
    minor: Spell[] | null;
    /** null without a lore */
    arcane: Spell[] | null;
    lores: CharacterLore[];
};

/** A spell the character can memorize, with what it costs: shown, never spent. */
export type AvailableSpell = Spell & {
    kind: SpellKind;
    /** the name of its lore, null for petty and arcane spells */
    lore: string | null;
    cost: number;
};

const WILLPOWER = 'Volontà';
const INTELLIGENCE = 'Intelligenza';

/**
 * Magia Minore: the first WPB petty spells come with the talent, then 50 XP
 * each up to 2×WPB spells known, 100 XP up to 3×WPB, and so on.
 */
export function pettySpellCost(known: number, willpowerBonus: number): number {
    const step = Math.max(1, willpowerBonus);
    return 50 * Math.floor(known / step);
}

/** Magia Arcana: 100 XP each up to IntB spells known, 200 XP up to 2×IntB, and so on. */
export function loreSpellCost(
    known: number,
    intelligenceBonus: number,
): number {
    const step = Math.max(1, intelligenceBonus);
    return 100 * (Math.floor(known / step) + 1);
}

type SpellRow = Spell & { kind: SpellKind; loreId: number | null };

const toSpell = ({
    id,
    name,
    cn,
    range,
    targets,
    duration,
    description,
}: SpellRow): Spell => ({
    id,
    name,
    cn,
    range,
    targets,
    duration,
    description,
});

export function createMagicService(
    usersRepo: UsersRepo,
    charactersRepo: CharactersRepo,
    magicRepo: MagicRepo,
    characterSpellsRepo: CharacterSpellsRepo,
) {
    const activeCharacterId = (userId: string) =>
        findActiveCharacterId(usersRepo, charactersRepo, userId);

    /** What the character's talents give access to, and the spells it could learn. */
    const findAccess = async (specializationIds: number[]) => {
        const pettyId = await magicRepo.findPettyMagicSpecializationId();
        const petty =
            pettyId !== undefined && specializationIds.includes(pettyId);
        const lores =
            await magicRepo.findLoresBySpecializations(specializationIds);
        const spells: SpellRow[] = await magicRepo.findAccessibleSpells({
            petty,
            loreIds: lores.map((l) => l.id),
        });
        return { petty, lores, spells };
    };

    /** The spells it can learn that it memorized: the others stay stored, hidden. */
    const findKnown = async (characterId: number, spells: SpellRow[]) => {
        const memorized = new Set(
            await characterSpellsRepo.findSpellIds(characterId),
        );
        return spells.filter((s) => memorized.has(s.id));
    };

    return {
        /**
         * The magic section of the sheet, from the talents the character owns:
         * null when it has neither Magia Minore nor a lore. Spells memorized
         * stay stored when the talent is lost and show again once it is back.
         */
        findForCharacter: async (
            characterId: number,
            specializationIds: number[],
        ): Promise<Magic | null> => {
            const { petty, lores, spells } =
                await findAccess(specializationIds);
            if (!petty && lores.length === 0) return null;
            const known = await findKnown(characterId, spells);
            const ofKind = (kind: SpellKind) =>
                known.filter((s) => s.kind === kind).map(toSpell);
            return {
                minor: petty ? ofKind('minor') : null,
                arcane: lores.length > 0 ? ofKind('arcane') : null,
                lores: lores.map((lore) => ({
                    id: lore.id,
                    name: lore.name,
                    description: lore.description,
                    ingredients: lore.ingredients,
                    wind: {
                        specializationId: lore.wind.id,
                        name: lore.wind.name,
                    },
                    spells: known
                        .filter((s) => s.loreId === lore.id)
                        .map(toSpell),
                })),
            };
        },
        /**
         * The spells the character can learn and has not memorized yet, with
         * their cost: petty spells count apart from arcane and lore ones.
         */
        findAvailableSpells: async (
            userId: string,
        ): Promise<AvailableSpell[]> => {
            const characterId = await activeCharacterId(userId);
            const { lores, spells } = await findAccess(
                await charactersRepo.findTalentSpecializationIds(characterId),
            );
            const known = new Set(
                (await findKnown(characterId, spells)).map((s) => s.id),
            );
            const pools = await charactersRepo.findPools(characterId);
            const talents = pools.talents.map((t) => ({
                name: t.specialization.talent.name,
                advancement: t.advancement,
            }));
            const bonus = (name: string) => {
                const c = pools.characteristics.find(
                    (c) => c.characteristic.name === name,
                );
                if (!c) return 0;
                return Math.floor(
                    (c.value +
                        characteristicTalentBonus(name, talents) +
                        c.advancement) /
                        10,
                );
            };
            const knownOf = (kinds: SpellKind[]) =>
                spells.filter((s) => known.has(s.id) && kinds.includes(s.kind))
                    .length;
            const pettyCost = pettySpellCost(
                knownOf(['minor']),
                bonus(WILLPOWER),
            );
            const loreCost = loreSpellCost(
                knownOf(['arcane', 'lore']),
                bonus(INTELLIGENCE),
            );
            const loreName = new Map(lores.map((l) => [l.id, l.name]));
            return spells
                .filter((s) => !known.has(s.id))
                .map((s) => ({
                    ...toSpell(s),
                    kind: s.kind,
                    lore:
                        s.loreId === null
                            ? null
                            : (loreName.get(s.loreId) ?? null),
                    cost: s.kind === 'minor' ? pettyCost : loreCost,
                }));
        },
        /** Experience is not spent: the player, or the master, does it. */
        addSpell: async (userId: string, spellId: number): Promise<void> => {
            const characterId = await activeCharacterId(userId);
            const spell = await magicRepo.findSpell(spellId);
            if (!spell) {
                throw new SpellNotFoundError(spellId);
            }
            const { spells } = await findAccess(
                await charactersRepo.findTalentSpecializationIds(characterId),
            );
            if (!spells.some((s) => s.id === spellId)) {
                throw new SpellNotAccessibleError(spellId);
            }
            const memorized =
                await characterSpellsRepo.findSpellIds(characterId);
            if (memorized.includes(spellId)) {
                throw new SpellAlreadyKnownError(spellId);
            }
            await characterSpellsRepo.add(characterId, spellId);
        },
        removeSpell: async (userId: string, spellId: number): Promise<void> => {
            const characterId = await activeCharacterId(userId);
            const memorized =
                await characterSpellsRepo.findSpellIds(characterId);
            if (!memorized.includes(spellId)) {
                throw new CharacterSpellNotFoundError(spellId);
            }
            await characterSpellsRepo.remove(characterId, spellId);
        },
    };
}

export type MagicService = ReturnType<typeof createMagicService>;
