import type { WeaponKind, WeaponReach } from '@/db/index.js';
import {
    CharacterWeaponNotFoundError,
    InvalidWeaponError,
    WeaponNotFoundError,
} from '@/errors/equipment.errors.js';
import type {
    CharacterWeaponFields,
    CharacterWeaponsRepo,
} from '@/repository/character-weapons.repo.js';
import type { CharactersRepo } from '@/repository/characters.repo.js';
import type { UsersRepo } from '@/repository/users.repo.js';
import type { WeaponsRepo } from '@/repository/weapons.repo.js';

import { findActiveCharacterId } from './active-character.js';
import {
    type ItemQuality,
    type QualityInput,
    type QualityOption,
    toItemQuality,
    toQualityOption,
    validateQualities,
} from './item-qualities.js';

/** A weapon of the manual, to pick from. */
export type CatalogueWeapon = { id: number } & CharacterWeaponFields & {
        encumbrance: number | null;
        availability: string | null;
        qualities: ItemQuality[];
    };

/** A weapon of the character: a copy of a catalogue one (weaponId) or a custom one. */
export type CharacterWeapon = {
    id: number;
    weaponId: number | null;
    /** in hand: only a wielded shield adds its Armour Points */
    wielded: boolean;
} & CharacterWeaponFields & { qualities: ItemQuality[] };

export type CustomWeaponInput = {
    name: string;
    group: string;
    kind: WeaponKind;
    twoHanded?: boolean;
    reach?: WeaponReach | null;
    range?: string | null;
    damage?: number | null;
    damageAddsSb?: boolean;
    priceGold?: number | null;
    priceSilver?: number | null;
    priceCopper?: number | null;
    notes?: string | null;
    qualities?: QualityInput[];
};

export type WeaponChanges = Partial<CharacterWeaponFields> & {
    wielded?: boolean;
    qualities?: QualityInput[];
};

const blankToNull = (value: string | null | undefined) => {
    const trimmed = value?.trim();
    return trimmed ? trimmed : null;
};

export function createWeaponsService(
    usersRepo: UsersRepo,
    charactersRepo: CharactersRepo,
    weaponsRepo: WeaponsRepo,
    characterWeaponsRepo: CharacterWeaponsRepo,
) {
    const activeCharacterId = (userId: string) =>
        findActiveCharacterId(usersRepo, charactersRepo, userId);

    const checkQualities = async (input: QualityInput[]) =>
        validateQualities(
            input,
            await weaponsRepo.findQualitiesByIds(input.map((q) => q.qualityId)),
            'weapon',
            (reason) => new InvalidWeaponError(reason),
        );

    /** A melee weapon has no range and a ranged one no reach (the DB checks it too). */
    const checkKind = (fields: {
        kind: WeaponKind;
        reach: WeaponReach | null;
        range: string | null;
    }) => {
        if (fields.kind === 'melee' && fields.range !== null) {
            throw new InvalidWeaponError('a melee weapon has no range');
        }
        if (fields.kind === 'ranged' && fields.reach !== null) {
            throw new InvalidWeaponError('a ranged weapon has no reach');
        }
    };

    const requireText = (value: string, field: string) => {
        const trimmed = value.trim();
        if (trimmed === '') {
            throw new InvalidWeaponError(`${field} is empty`);
        }
        return trimmed;
    };

    return {
        findCatalogue: async (): Promise<CatalogueWeapon[]> => {
            const rows = await weaponsRepo.findAll();
            return rows.map((w) => ({
                id: w.id,
                name: w.name,
                group: w.group,
                kind: w.kind,
                twoHanded: w.twoHanded,
                reach: w.reach,
                range: w.range,
                damage: w.damage,
                damageAddsSb: w.damageAddsSb,
                encumbrance: w.encumbrance,
                priceGold: w.priceGold,
                priceSilver: w.priceSilver,
                priceCopper: w.priceCopper,
                availability: w.availability,
                notes: w.notes,
                qualities: w.qualities.map(toItemQuality),
            }));
        },
        findQualities: async (): Promise<QualityOption[]> => {
            const rows = await weaponsRepo.findWeaponQualities();
            return rows.map(toQualityOption);
        },
        /** Copies the catalogue weapon (values and qualities) to the character. */
        addFromCatalogue: async (
            userId: string,
            weaponId: number,
        ): Promise<{ id: number }> => {
            const characterId = await activeCharacterId(userId);
            const weapon = await weaponsRepo.findById(weaponId);
            if (!weapon) {
                throw new WeaponNotFoundError(weaponId);
            }
            const fields: CharacterWeaponFields = {
                name: weapon.name,
                group: weapon.group,
                kind: weapon.kind,
                twoHanded: weapon.twoHanded,
                reach: weapon.reach,
                range: weapon.range,
                damage: weapon.damage,
                damageAddsSb: weapon.damageAddsSb,
                priceGold: weapon.priceGold,
                priceSilver: weapon.priceSilver,
                priceCopper: weapon.priceCopper,
                notes: weapon.notes,
            };
            const qualities = weapon.qualities.map(({ qualityId, grade }) => ({
                qualityId,
                grade,
            }));
            const id = await characterWeaponsRepo.add(
                characterId,
                weapon.id,
                fields,
                qualities,
            );
            return { id };
        },
        addCustom: async (
            userId: string,
            input: CustomWeaponInput,
        ): Promise<{ id: number }> => {
            const characterId = await activeCharacterId(userId);
            const fields: CharacterWeaponFields = {
                name: requireText(input.name, 'name'),
                group: requireText(input.group, 'group'),
                kind: input.kind,
                twoHanded: input.twoHanded ?? false,
                reach: input.reach ?? null,
                range: blankToNull(input.range),
                damage: input.damage ?? null,
                damageAddsSb: input.damageAddsSb ?? false,
                priceGold: input.priceGold ?? null,
                priceSilver: input.priceSilver ?? null,
                priceCopper: input.priceCopper ?? null,
                notes: blankToNull(input.notes),
            };
            checkKind(fields);
            const qualities = await checkQualities(input.qualities ?? []);
            const id = await characterWeaponsRepo.add(
                characterId,
                null,
                fields,
                qualities,
            );
            return { id };
        },
        /**
         * Changing the kind clears the field that no longer applies (reach or range), unless the
         * same request sets it, which is an error.
         */
        update: async (
            userId: string,
            id: number,
            input: WeaponChanges,
        ): Promise<void> => {
            const { qualities: qualitiesInput, ...changes } = input;
            if (
                Object.keys(changes).length === 0 &&
                qualitiesInput === undefined
            ) {
                throw new InvalidWeaponError('nothing to update');
            }
            const characterId = await activeCharacterId(userId);
            const current = await characterWeaponsRepo.find(characterId, id);
            if (!current) {
                throw new CharacterWeaponNotFoundError(id);
            }

            const update: Partial<
                CharacterWeaponFields & { wielded: boolean }
            > = { ...changes };
            if (changes.name !== undefined) {
                update.name = requireText(changes.name, 'name');
            }
            if (changes.group !== undefined) {
                update.group = requireText(changes.group, 'group');
            }
            if ('range' in changes) update.range = blankToNull(changes.range);
            if ('notes' in changes) update.notes = blankToNull(changes.notes);

            const kind = update.kind ?? current.kind;
            if (kind === 'melee' && !('range' in update)) update.range = null;
            if (kind === 'ranged' && !('reach' in update)) update.reach = null;
            checkKind({
                kind,
                reach:
                    update.reach !== undefined ? update.reach : current.reach,
                range:
                    update.range !== undefined ? update.range : current.range,
            });

            const qualities =
                qualitiesInput === undefined
                    ? undefined
                    : await checkQualities(qualitiesInput);
            await characterWeaponsRepo.update(
                characterId,
                id,
                update,
                qualities,
            );
        },
        remove: async (userId: string, id: number): Promise<void> => {
            const characterId = await activeCharacterId(userId);
            const current = await characterWeaponsRepo.find(characterId, id);
            if (!current) {
                throw new CharacterWeaponNotFoundError(id);
            }
            await characterWeaponsRepo.remove(characterId, id);
        },
    };
}

export type WeaponsService = ReturnType<typeof createWeaponsService>;
