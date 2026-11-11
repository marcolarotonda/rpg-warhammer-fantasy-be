import type {
    ItemQualityKind,
    ItemQualityScope,
    WeaponKind,
    WeaponReach,
} from '@/db/index.js';
import { ActiveCharacterNotFoundError } from '@/errors/characters.errors.js';
import { UserNotFoundError } from '@/errors/users.errors.js';
import {
    CharacterWeaponNotFoundError,
    InvalidWeaponError,
    WeaponNotFoundError,
} from '@/errors/weapons.errors.js';
import type {
    CharacterWeaponFields,
    CharacterWeaponsRepo,
    WeaponQualityValue,
} from '@/repository/character-weapons.repo.js';
import type { CharactersRepo } from '@/repository/characters.repo.js';
import type { UsersRepo } from '@/repository/users.repo.js';
import type { WeaponsRepo } from '@/repository/weapons.repo.js';

/** A Quality or Flaw as shown on a weapon, with its grade and the manual's text. */
export type WeaponQuality = {
    /** item_qualities.id */
    id: number;
    name: string;
    kind: ItemQualityKind;
    graded: boolean;
    grade: number | null;
    description: string;
};

/** A Quality or Flaw that can be put on a weapon. */
export type QualityOption = {
    id: number;
    name: string;
    kind: ItemQualityKind;
    graded: boolean;
    appliesTo: ItemQualityScope;
    description: string;
};

/** A weapon of the manual, to pick from. */
export type CatalogueWeapon = { id: number } & CharacterWeaponFields & {
        encumbrance: number | null;
        availability: string | null;
        qualities: WeaponQuality[];
    };

/** A weapon of the character: a copy of a catalogue one (weaponId) or a custom one. */
export type CharacterWeapon = {
    id: number;
    weaponId: number | null;
} & CharacterWeaponFields & { qualities: WeaponQuality[] };

export type WeaponQualityInput = { qualityId: number; grade?: number | null };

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
    qualities?: WeaponQualityInput[];
};

export type WeaponChanges = Partial<CharacterWeaponFields> & {
    qualities?: WeaponQualityInput[];
};

type QualityRow = {
    id: number;
    name: string;
    kind: ItemQualityKind;
    graded: boolean;
    description: string;
};

export function toWeaponQuality(row: {
    grade: number | null;
    quality: QualityRow;
}): WeaponQuality {
    const { id, name, kind, graded, description } = row.quality;
    return { id, name, kind, graded, grade: row.grade, description };
}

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
    const findActiveCharacterId = async (userId: string): Promise<number> => {
        const user = await usersRepo.findByUserId(userId);
        if (!user) {
            throw new UserNotFoundError(userId);
        }
        const characterId = await charactersRepo.findActiveId(user.id);
        if (characterId === undefined) {
            throw new ActiveCharacterNotFoundError(userId);
        }
        return characterId;
    };

    /**
     * Each quality must exist and fit a weapon, once only; graded ones need a grade of at
     * least 1, the others none.
     */
    const validateQualities = async (
        input: WeaponQualityInput[],
    ): Promise<WeaponQualityValue[]> => {
        const ids = input.map((q) => q.qualityId);
        if (new Set(ids).size !== ids.length) {
            throw new InvalidWeaponError('a quality is repeated');
        }
        const rows = await weaponsRepo.findQualitiesByIds(ids);
        return input.map(({ qualityId, grade }) => {
            const quality = rows.find((r) => r.id === qualityId);
            if (!quality || quality.appliesTo === 'armour') {
                throw new InvalidWeaponError(
                    `quality ${qualityId} does not exist for weapons`,
                );
            }
            if (quality.graded) {
                if (grade === undefined || grade === null || grade < 1) {
                    throw new InvalidWeaponError(
                        `${quality.name} needs a grade of at least 1`,
                    );
                }
                return { qualityId, grade };
            }
            if (grade !== undefined && grade !== null) {
                throw new InvalidWeaponError(`${quality.name} has no grade`);
            }
            return { qualityId, grade: null };
        });
    };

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
                qualities: w.qualities.map(toWeaponQuality),
            }));
        },
        findQualities: async (): Promise<QualityOption[]> => {
            const rows = await weaponsRepo.findWeaponQualities();
            return rows.map(
                ({ id, name, kind, graded, appliesTo, description }) => ({
                    id,
                    name,
                    kind,
                    graded,
                    appliesTo,
                    description,
                }),
            );
        },
        /** Copies the catalogue weapon (values and qualities) to the character. */
        addFromCatalogue: async (
            userId: string,
            weaponId: number,
        ): Promise<{ id: number }> => {
            const characterId = await findActiveCharacterId(userId);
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
            const characterId = await findActiveCharacterId(userId);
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
            const qualities = await validateQualities(input.qualities ?? []);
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
            const characterId = await findActiveCharacterId(userId);
            const current = await characterWeaponsRepo.find(characterId, id);
            if (!current) {
                throw new CharacterWeaponNotFoundError(id);
            }

            const update: Partial<CharacterWeaponFields> = { ...changes };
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
                    : await validateQualities(qualitiesInput);
            await characterWeaponsRepo.update(
                characterId,
                id,
                update,
                qualities,
            );
        },
        remove: async (userId: string, id: number): Promise<void> => {
            const characterId = await findActiveCharacterId(userId);
            const current = await characterWeaponsRepo.find(characterId, id);
            if (!current) {
                throw new CharacterWeaponNotFoundError(id);
            }
            await characterWeaponsRepo.remove(characterId, id);
        },
    };
}

export type WeaponsService = ReturnType<typeof createWeaponsService>;
