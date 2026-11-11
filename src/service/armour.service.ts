import {
    ArmourNotFoundError,
    CharacterArmourNotFoundError,
    InvalidArmourError,
} from '@/errors/equipment.errors.js';
import type { ArmourRepo } from '@/repository/armour.repo.js';
import type {
    CharacterArmourFields,
    CharacterArmourRepo,
} from '@/repository/character-armour.repo.js';
import type { CharactersRepo } from '@/repository/characters.repo.js';
import type { UsersRepo } from '@/repository/users.repo.js';

import { findActiveCharacterId } from './active-character.js';
import {
    type ItemQuality,
    type QualityInput,
    type QualityOption,
    toItemQuality,
    toQualityOption,
    validateQualities,
} from './item-qualities.js';

/** A piece of armour of the manual, to pick from. */
export type CatalogueArmour = { id: number } & CharacterArmourFields & {
        encumbrance: number | null;
        availability: string | null;
        qualities: ItemQuality[];
    };

/** A piece of armour of the character: a copy of a catalogue one (armourId) or a custom one. */
export type CharacterArmour = {
    id: number;
    armourId: number | null;
    /** only the pieces worn add their Armour Points */
    worn: boolean;
} & CharacterArmourFields & { qualities: ItemQuality[] };

export type CustomArmourInput = {
    name: string;
    group: string;
    coversHead?: boolean;
    coversArms?: boolean;
    coversBody?: boolean;
    coversLegs?: boolean;
    ap: number;
    penalty?: string | null;
    priceGold?: number | null;
    priceSilver?: number | null;
    priceCopper?: number | null;
    notes?: string | null;
    qualities?: QualityInput[];
};

export type ArmourChanges = Partial<CharacterArmourFields> & {
    worn?: boolean;
    qualities?: QualityInput[];
};

const blankToNull = (value: string | null | undefined) => {
    const trimmed = value?.trim();
    return trimmed ? trimmed : null;
};

type Locations = Pick<
    CharacterArmourFields,
    'coversHead' | 'coversArms' | 'coversBody' | 'coversLegs'
>;

export function createArmourService(
    usersRepo: UsersRepo,
    charactersRepo: CharactersRepo,
    armourRepo: ArmourRepo,
    characterArmourRepo: CharacterArmourRepo,
) {
    const activeCharacterId = (userId: string) =>
        findActiveCharacterId(usersRepo, charactersRepo, userId);

    const checkQualities = async (input: QualityInput[]) =>
        validateQualities(
            input,
            await armourRepo.findQualitiesByIds(input.map((q) => q.qualityId)),
            'armour',
            (reason) => new InvalidArmourError(reason),
        );

    /** A piece of armour protects at least one location (the DB checks it too). */
    const checkLocations = (l: Locations) => {
        if (!l.coversHead && !l.coversArms && !l.coversBody && !l.coversLegs) {
            throw new InvalidArmourError('it covers no location');
        }
    };

    const requireText = (value: string, field: string) => {
        const trimmed = value.trim();
        if (trimmed === '') {
            throw new InvalidArmourError(`${field} is empty`);
        }
        return trimmed;
    };

    return {
        findCatalogue: async (): Promise<CatalogueArmour[]> => {
            const rows = await armourRepo.findAll();
            return rows.map((a) => ({
                id: a.id,
                name: a.name,
                group: a.group,
                coversHead: a.coversHead,
                coversArms: a.coversArms,
                coversBody: a.coversBody,
                coversLegs: a.coversLegs,
                ap: a.ap,
                penalty: a.penalty,
                encumbrance: a.encumbrance,
                priceGold: a.priceGold,
                priceSilver: a.priceSilver,
                priceCopper: a.priceCopper,
                availability: a.availability,
                notes: a.notes,
                qualities: a.qualities.map(toItemQuality),
            }));
        },
        findQualities: async (): Promise<QualityOption[]> => {
            const rows = await armourRepo.findArmourQualities();
            return rows.map(toQualityOption);
        },
        /** Copies the catalogue armour (values and qualities) to the character. */
        addFromCatalogue: async (
            userId: string,
            armourId: number,
        ): Promise<{ id: number }> => {
            const characterId = await activeCharacterId(userId);
            const piece = await armourRepo.findById(armourId);
            if (!piece) {
                throw new ArmourNotFoundError(armourId);
            }
            const fields: CharacterArmourFields = {
                name: piece.name,
                group: piece.group,
                coversHead: piece.coversHead,
                coversArms: piece.coversArms,
                coversBody: piece.coversBody,
                coversLegs: piece.coversLegs,
                ap: piece.ap,
                penalty: piece.penalty,
                priceGold: piece.priceGold,
                priceSilver: piece.priceSilver,
                priceCopper: piece.priceCopper,
                notes: piece.notes,
            };
            const qualities = piece.qualities.map(({ qualityId, grade }) => ({
                qualityId,
                grade,
            }));
            const id = await characterArmourRepo.add(
                characterId,
                piece.id,
                fields,
                qualities,
            );
            return { id };
        },
        addCustom: async (
            userId: string,
            input: CustomArmourInput,
        ): Promise<{ id: number }> => {
            const characterId = await activeCharacterId(userId);
            const fields: CharacterArmourFields = {
                name: requireText(input.name, 'name'),
                group: requireText(input.group, 'group'),
                coversHead: input.coversHead ?? false,
                coversArms: input.coversArms ?? false,
                coversBody: input.coversBody ?? false,
                coversLegs: input.coversLegs ?? false,
                ap: input.ap,
                penalty: blankToNull(input.penalty),
                priceGold: input.priceGold ?? null,
                priceSilver: input.priceSilver ?? null,
                priceCopper: input.priceCopper ?? null,
                notes: blankToNull(input.notes),
            };
            checkLocations(fields);
            const qualities = await checkQualities(input.qualities ?? []);
            const id = await characterArmourRepo.add(
                characterId,
                null,
                fields,
                qualities,
            );
            return { id };
        },
        update: async (
            userId: string,
            id: number,
            input: ArmourChanges,
        ): Promise<void> => {
            const { qualities: qualitiesInput, ...changes } = input;
            if (
                Object.keys(changes).length === 0 &&
                qualitiesInput === undefined
            ) {
                throw new InvalidArmourError('nothing to update');
            }
            const characterId = await activeCharacterId(userId);
            const current = await characterArmourRepo.find(characterId, id);
            if (!current) {
                throw new CharacterArmourNotFoundError(id);
            }

            const update: Partial<CharacterArmourFields & { worn: boolean }> = {
                ...changes,
            };
            if (changes.name !== undefined) {
                update.name = requireText(changes.name, 'name');
            }
            if (changes.group !== undefined) {
                update.group = requireText(changes.group, 'group');
            }
            if ('penalty' in changes) {
                update.penalty = blankToNull(changes.penalty);
            }
            if ('notes' in changes) update.notes = blankToNull(changes.notes);
            checkLocations({ ...current, ...update });

            const qualities =
                qualitiesInput === undefined
                    ? undefined
                    : await checkQualities(qualitiesInput);
            await characterArmourRepo.update(
                characterId,
                id,
                update,
                qualities,
            );
        },
        remove: async (userId: string, id: number): Promise<void> => {
            const characterId = await activeCharacterId(userId);
            const current = await characterArmourRepo.find(characterId, id);
            if (!current) {
                throw new CharacterArmourNotFoundError(id);
            }
            await characterArmourRepo.remove(characterId, id);
        },
    };
}

export type ArmourService = ReturnType<typeof createArmourService>;
