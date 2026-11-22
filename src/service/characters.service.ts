import {
    AbilityAlreadyOwnedError,
    AbilityGroupGenericError,
    AbilityNotAddableError,
    AbilityNotOwnedError,
    AbilityNotRemovableError,
    AbilitySpecializationNotFoundError,
    ActiveCharacterExistsError,
    ActiveCharacterNotFoundError,
    CharacterNameTakenError,
    CharacteristicNotFoundError,
    InvalidCharacterCreationError,
    ItemNameTakenError,
    ItemNotFoundError,
    NothingToUpdateError,
    TalentAlreadyOwnedError,
    TalentNotAddableError,
    TalentNotOwnedError,
    TalentSpecializationNotFoundError,
} from '@/errors/characters.errors.js';
import { UserNotFoundError } from '@/errors/users.errors.js';
import type {
    AbilitiesRepo,
    GenericAbility,
} from '@/repository/abilities.repo.js';
import type { CareersRepo } from '@/repository/careers.repo.js';
import type {
    CharacterStatsChanges,
    CharacterWithSheet,
    CharacteristicChanges,
    CharactersQueries,
    CharactersRepo,
    ItemChanges,
    ItemPrice,
    NewCharacter,
    NewItem,
} from '@/repository/characters.repo.js';
import type { TalentsRepo } from '@/repository/talents.repo.js';
import type { UsersRepo } from '@/repository/users.repo.js';

import type { CharacterArmour } from './armour.service.js';
import type {
    CharacterCreationService,
    NamedRef,
    RaceCreationOption,
} from './character-creation.service.js';
import { toItemQuality } from './item-qualities.js';
import type { CharacterWeapon } from './weapons.service.js';
import {
    type WoundsSource,
    adjustCurrentWounds,
    computeMaxWounds,
} from './wounds.js';

export type CreateCharacterInput = {
    name: string;
    raceId: number;
    careerId: number;
};

export type CharacterAbility = {
    /** ability_specializations.id */
    id: number;
    abilityId: number;
    name: string;
    specialization: string | null;
    basic: boolean;
    group: boolean;
    characteristic: NamedRef;
    advancement: number;
    /** characteristic value (with its advances) + ability advances */
    value: number;
};

/** An ability specialization the character can add to its sheet. */
export type AvailableAbility = {
    /** ability_specializations.id */
    id: number;
    abilityId: number;
    name: string;
    specialization: string | null;
    basic: boolean;
    group: boolean;
    characteristic: NamedRef;
};

/** How many times a talent can be taken: shown only, never enforced. */
export type TalentMax = {
    type: string;
    value: number | null;
    /** set for 'characteristic_bonus': the bonus of this characteristic */
    characteristic: NamedRef | null;
};

export type CharacterTalent = {
    /** talent_specializations.id */
    id: number;
    talentId: number;
    name: string;
    specialization: string | null;
    group: boolean;
    description: string;
    tests: string | null;
    /** how many times the talent has been taken */
    advancement: number;
    max: TalentMax;
};

/** A talent specialization the character can add to its sheet. */
export type AvailableTalent = {
    /** talent_specializations.id */
    id: number;
    talentId: number;
    name: string;
    specialization: string | null;
    group: boolean;
    tests: string | null;
    max: TalentMax;
};

/** A generic item the character carries (weapons and armour are not items). */
export type CharacterItem = {
    id: number;
    name: string;
    quantity: number;
} & ItemPrice;

/** A new item: quantity 1 and no price unless given. */
export type NewItemInput = {
    name: string;
    quantity?: number;
} & Partial<ItemPrice>;

export type CharacterSheet = {
    id: number;
    name: string;
    race: NamedRef;
    career: {
        id: number;
        name: string;
        class: NamedRef;
        level: number;
        /** name of the current career level (e.g. Recluta) */
        levelName: string;
    };
    tier: NamedRef;
    standing: number;
    characteristics: (NamedRef & { value: number; advancement: number })[];
    abilities: CharacterAbility[];
    talents: CharacterTalent[];
    movement: number;
    healthCurrent: number;
    /** computed from characteristics and talents, never stored */
    healthMax: number;
    fateCurrent: number;
    fateMax: number;
    fortuneCurrent: number;
    fortuneMax: number;
    resilienceCurrent: number;
    resilienceMax: number;
    resolveCurrent: number;
    resolveMax: number;
    extraPoints: number;
    /** not spent yet; the total is expActual + expSpent */
    expActual: number;
    expSpent: number;
    moneyGold: number;
    moneySilver: number;
    moneyCopper: number;
    /** in insertion order */
    items: CharacterItem[];
    /** in insertion order */
    weapons: CharacterWeapon[];
    /** in insertion order */
    armour: CharacterArmour[];
};

/**
 * The sheet lists the abilities the character owns, plus the generic row
 * (advancement 0) of each basic ability whose generic row it does not own:
 * owning only some specializations of it does not hide the generic row. Advanced abilities
 * and specializations are on the sheet only once the user adds them.
 *
 * The creation only sets what follows from race and career. Advances,
 * abilities and talents are added later, from the character sheet.
 */
export function createCharactersService(
    usersRepo: UsersRepo,
    charactersRepo: CharactersRepo,
    careersRepo: CareersRepo,
    abilitiesRepo: AbilitiesRepo,
    talentsRepo: TalentsRepo,
    characterCreationService: CharacterCreationService,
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
     * Runs a change that can move the max wounds (characteristics, talents)
     * and keeps the current wounds in line with it (see adjustCurrentWounds).
     */
    const withWoundsAdjustment = async (
        characterId: number,
        change: (queries: CharactersQueries) => Promise<void>,
    ): Promise<void> => {
        await charactersRepo.transaction(async (queries) => {
            const before = await queries.findWounds(characterId);
            await change(queries);
            const after = await queries.findWounds(characterId);
            const maxBefore = computeMaxWounds(toWoundsSource(before));
            const maxAfter = computeMaxWounds(toWoundsSource(after));
            if (maxAfter !== maxBefore) {
                await queries.updateStats(characterId, {
                    healthCurrent: adjustCurrentWounds(
                        before.healthCurrent,
                        maxBefore,
                        maxAfter,
                    ),
                });
            }
        });
    };

    return {
        findActiveByUserId: async (userId: string): Promise<CharacterSheet> => {
            const user = await usersRepo.findByUserId(userId);
            if (!user) {
                throw new UserNotFoundError(userId);
            }
            const character = await charactersRepo.findActiveWithSheet(user.id);
            if (!character) {
                throw new ActiveCharacterNotFoundError(userId);
            }
            const allAbilities = await abilitiesRepo.findAllGeneric();
            return toCharacterSheet(
                character,
                allAbilities.filter((generic) => generic.ability.basic),
            );
        },
        findAvailableAbilities: async (
            userId: string,
        ): Promise<AvailableAbility[]> => {
            const characterId = await findActiveCharacterId(userId);
            const owned = new Set(
                await charactersRepo.findAbilitySpecializationIds(characterId),
            );
            const specializations =
                await abilitiesRepo.findAllSpecializations();
            return specializations
                .filter((s) => isAddable(s) && !owned.has(s.id))
                .map(({ id, name, ability }): AvailableAbility => ({
                    id,
                    abilityId: ability.id,
                    name: ability.name,
                    specialization: name,
                    basic: ability.basic,
                    group: ability.group,
                    characteristic: ability.characteristic,
                }))
                .sort(byName);
        },
        /**
         * Sets the advances of an ability on the sheet: one the character owns,
         * or the generic row of a basic ability, which is on the sheet even
         * without a row of its own (the row is created then). The generic row of
         * a grouped ability takes no advances: they go to a specialization.
         */
        updateAbilityAdvancement: async (
            userId: string,
            specializationId: number,
            advancement: number,
        ): Promise<void> => {
            const characterId = await findActiveCharacterId(userId);
            const specialization =
                await abilitiesRepo.findSpecialization(specializationId);
            if (!specialization) {
                throw new AbilitySpecializationNotFoundError(specializationId);
            }
            if (isGroupGeneric(specialization)) {
                throw new AbilityGroupGenericError(specializationId);
            }
            if (isAddable(specialization)) {
                const owned =
                    await charactersRepo.findAbilitySpecializationIds(
                        characterId,
                    );
                if (!owned.includes(specializationId)) {
                    throw new AbilityNotOwnedError(specializationId);
                }
            }
            await charactersRepo.setAbilityAdvancement(
                characterId,
                specializationId,
                advancement,
            );
        },
        /**
         * Removes an ability the user added, whatever its advances: they are
         * lost. The generic row of a basic ability cannot be removed, as it is
         * always on the sheet (removing it would only reset its advances).
         */
        removeAbility: async (
            userId: string,
            specializationId: number,
        ): Promise<void> => {
            const characterId = await findActiveCharacterId(userId);
            const specialization =
                await abilitiesRepo.findSpecialization(specializationId);
            if (!specialization) {
                throw new AbilitySpecializationNotFoundError(specializationId);
            }
            if (!isAddable(specialization)) {
                throw new AbilityNotRemovableError(specializationId);
            }
            const owned =
                await charactersRepo.findAbilitySpecializationIds(characterId);
            if (!owned.includes(specializationId)) {
                throw new AbilityNotOwnedError(specializationId);
            }
            await charactersRepo.removeAbility(characterId, specializationId);
        },
        /**
         * Sets any of the numeric stats (wounds, fate, experience, money...).
         * Each one is independent of the others; the current wounds are
         * capped to the max wounds, which are computed and not set here.
         */
        updateStats: async (
            userId: string,
            changes: CharacterStatsChanges,
        ): Promise<void> => {
            if (Object.keys(changes).length === 0) {
                throw new NothingToUpdateError();
            }
            const characterId = await findActiveCharacterId(userId);
            const update = { ...changes };
            if (update.healthCurrent !== undefined) {
                const wounds = await charactersRepo.findWounds(characterId);
                update.healthCurrent = Math.min(
                    update.healthCurrent,
                    computeMaxWounds(toWoundsSource(wounds)),
                );
            }
            await charactersRepo.updateStats(characterId, update);
        },
        /**
         * Sets the initial value and/or the advances of a characteristic.
         * The current wounds follow the max wounds (see withWoundsAdjustment);
         * the ability values follow on the next read of the sheet.
         */
        updateCharacteristic: async (
            userId: string,
            characteristicId: number,
            changes: CharacteristicChanges,
        ): Promise<void> => {
            if (Object.keys(changes).length === 0) {
                throw new NothingToUpdateError();
            }
            const characterId = await findActiveCharacterId(userId);
            const characteristic = await charactersRepo.findCharacteristic(
                characterId,
                characteristicId,
            );
            if (!characteristic) {
                throw new CharacteristicNotFoundError(characteristicId);
            }
            await withWoundsAdjustment(characterId, (queries) =>
                queries.updateCharacteristic(
                    characterId,
                    characteristicId,
                    changes,
                ),
            );
        },
        addAbility: async (
            userId: string,
            specializationId: number,
        ): Promise<void> => {
            const characterId = await findActiveCharacterId(userId);
            const specialization =
                await abilitiesRepo.findSpecialization(specializationId);
            if (!specialization) {
                throw new AbilitySpecializationNotFoundError(specializationId);
            }
            if (!isAddable(specialization)) {
                throw new AbilityNotAddableError(specializationId);
            }
            const owned =
                await charactersRepo.findAbilitySpecializationIds(characterId);
            if (owned.includes(specializationId)) {
                throw new AbilityAlreadyOwnedError(specializationId);
            }
            await charactersRepo.addAbility(characterId, specializationId);
        },
        findAvailableTalents: async (
            userId: string,
        ): Promise<AvailableTalent[]> => {
            const characterId = await findActiveCharacterId(userId);
            const owned = new Set(
                await charactersRepo.findTalentSpecializationIds(characterId),
            );
            const specializations = await talentsRepo.findAllSpecializations();
            return specializations
                .filter((s) => isTalentAddable(s) && !owned.has(s.id))
                .map(({ id, name, talent }): AvailableTalent => ({
                    id,
                    talentId: talent.id,
                    name: talent.name,
                    specialization: name,
                    group: talent.group,
                    tests: talent.tests,
                    max: toTalentMax(talent),
                }))
                .sort(byName);
        },
        /** Adds a talent taken once; the max is not checked. */
        addTalent: async (
            userId: string,
            specializationId: number,
        ): Promise<void> => {
            const characterId = await findActiveCharacterId(userId);
            const specialization =
                await talentsRepo.findSpecialization(specializationId);
            if (!specialization) {
                throw new TalentSpecializationNotFoundError(specializationId);
            }
            if (!isTalentAddable(specialization)) {
                throw new TalentNotAddableError(specializationId);
            }
            const owned =
                await charactersRepo.findTalentSpecializationIds(characterId);
            if (owned.includes(specializationId)) {
                throw new TalentAlreadyOwnedError(specializationId);
            }
            await withWoundsAdjustment(characterId, (queries) =>
                queries.addTalent(characterId, specializationId),
            );
        },
        /**
         * Sets how many times an owned talent is taken (at least 1: to drop it,
         * it is removed). The max is shown on the sheet but not enforced.
         */
        updateTalentAdvancement: async (
            userId: string,
            specializationId: number,
            advancement: number,
        ): Promise<void> => {
            const characterId = await findActiveCharacterId(userId);
            const owned =
                await charactersRepo.findTalentSpecializationIds(characterId);
            if (!owned.includes(specializationId)) {
                throw new TalentNotOwnedError(specializationId);
            }
            await withWoundsAdjustment(characterId, (queries) =>
                queries.setTalentAdvancement(
                    characterId,
                    specializationId,
                    advancement,
                ),
            );
        },
        removeTalent: async (
            userId: string,
            specializationId: number,
        ): Promise<void> => {
            const characterId = await findActiveCharacterId(userId);
            const owned =
                await charactersRepo.findTalentSpecializationIds(characterId);
            if (!owned.includes(specializationId)) {
                throw new TalentNotOwnedError(specializationId);
            }
            await withWoundsAdjustment(characterId, (queries) =>
                queries.removeTalent(characterId, specializationId),
            );
        },
        addItem: async (
            userId: string,
            input: NewItemInput,
        ): Promise<{ id: number }> => {
            const characterId = await findActiveCharacterId(userId);
            const name = input.name.trim();
            const items = await charactersRepo.findItems(characterId);
            if (items.some((item) => sameName(item.name, name))) {
                throw new ItemNameTakenError(name);
            }
            const item: NewItem = {
                name,
                quantity: input.quantity ?? 1,
                priceGold: input.priceGold ?? null,
                priceSilver: input.priceSilver ?? null,
                priceCopper: input.priceCopper ?? null,
            };
            return { id: await charactersRepo.addItem(characterId, item) };
        },
        /** A null price part clears it. */
        updateItem: async (
            userId: string,
            itemId: number,
            changes: ItemChanges,
        ): Promise<void> => {
            if (Object.keys(changes).length === 0) {
                throw new NothingToUpdateError();
            }
            const characterId = await findActiveCharacterId(userId);
            const items = await charactersRepo.findItems(characterId);
            if (!items.some((item) => item.id === itemId)) {
                throw new ItemNotFoundError(itemId);
            }
            const update = { ...changes };
            if (update.name !== undefined) {
                const name = update.name.trim();
                if (
                    items.some(
                        (item) =>
                            item.id !== itemId && sameName(item.name, name),
                    )
                ) {
                    throw new ItemNameTakenError(name);
                }
                update.name = name;
            }
            await charactersRepo.updateItem(characterId, itemId, update);
        },
        removeItem: async (userId: string, itemId: number): Promise<void> => {
            const characterId = await findActiveCharacterId(userId);
            const items = await charactersRepo.findItems(characterId);
            if (!items.some((item) => item.id === itemId)) {
                throw new ItemNotFoundError(itemId);
            }
            await charactersRepo.removeItem(characterId, itemId);
        },
        deleteCharacter: async (userId: string): Promise<void> => {
            const characterId = await findActiveCharacterId(userId);
            await charactersRepo.deactivate(characterId);
        },
        createCharacter: async (
            userId: string,
            input: CreateCharacterInput,
        ): Promise<void> => {
            const user = await usersRepo.findByUserId(userId);
            if (!user) {
                throw new UserNotFoundError(userId);
            }
            if (await charactersRepo.hasActiveCharacter(user.id)) {
                throw new ActiveCharacterExistsError(userId);
            }
            const name = input.name.trim();
            if (name === '') {
                throw new InvalidCharacterCreationError('name is empty');
            }
            if (await charactersRepo.nameExists(user.id, name)) {
                throw new CharacterNameTakenError(name);
            }

            const race = await characterCreationService.getRace(input.raceId);
            const career = await characterCreationService.getCareer(
                input.careerId,
            );
            const status = await careersRepo.findStatus(career.id, 1);
            if (!status) {
                throw new InvalidCharacterCreationError(
                    `career ${career.id} has no first level`,
                );
            }

            const characteristics = baseCharacteristics(race);
            // a new character has no talents yet
            const wounds = computeMaxWounds({
                woundsUseStrength: race.woundsUseStrength,
                characteristics: race.characteristics.map((c) => ({
                    name: c.name,
                    value: c.modifier,
                    advancement: 0,
                })),
                talents: [],
            });

            await charactersRepo.create({
                character: {
                    userId: user.id,
                    name,
                    raceId: race.id,
                    movement: race.movement,
                    healthCurrent: wounds,
                    fateCurrent: race.fate,
                    fateMax: race.fate,
                    fortuneCurrent: race.fate,
                    fortuneMax: race.fate,
                    resilienceCurrent: race.resilience,
                    resilienceMax: race.resilience,
                    resolveCurrent: race.resilience,
                    resolveMax: race.resilience,
                    // a separate value, not added to fate or resilience
                    extraPoints: race.extraPoints,
                    tierId: status.tierId,
                    standing: status.standing,
                },
                characteristics,
                career: { careerId: career.id, level: 1 },
            });
        },
    };
}

function toCharacterSheet(
    character: CharacterWithSheet,
    allAbilities: GenericAbility[],
): CharacterSheet {
    // the current career is the last one taken
    const current = character.careers.toSorted((a, b) => b.order - a.order)[0];
    if (!current) {
        throw new Error(`character ${character.id} has no career`);
    }
    const { career } = current;
    const levelName = career.status.find(
        (s) => s.level === current.level,
    )?.name;
    if (levelName === undefined) {
        throw new Error(`career ${career.id} has no level ${current.level}`);
    }
    return {
        id: character.id,
        name: character.name,
        race: { id: character.race.id, name: character.race.name },
        career: {
            id: career.id,
            name: career.name,
            class: career.class,
            level: current.level,
            levelName,
        },
        tier: character.tier,
        standing: character.standing,
        characteristics: character.characteristics
            .toSorted((a, b) => a.characteristic.order - b.characteristic.order)
            .map((c) => ({
                id: c.characteristic.id,
                name: c.characteristic.name,
                value: c.value,
                advancement: c.advancement,
            })),
        abilities: [
            ...character.abilities.map((a) =>
                toAbility(character, a.specialization, a.advancement),
            ),
            // a specialization (e.g. Mischia (Scherma)) does not replace the
            // generic row: only owning the generic row itself does
            ...allAbilities
                .filter(
                    (generic) =>
                        !character.abilities.some(
                            (a) => a.specialization.id === generic.id,
                        ),
                )
                .map((generic) => toAbility(character, generic, 0)),
        ].sort(byName),
        talents: character.talents
            .map(({ specialization, advancement }): CharacterTalent => {
                const { talent } = specialization;
                return {
                    id: specialization.id,
                    talentId: talent.id,
                    name: talent.name,
                    specialization: specialization.name,
                    group: talent.group,
                    description: talent.description,
                    tests: talent.tests,
                    advancement,
                    max: toTalentMax(talent),
                };
            })
            .sort(byName),
        movement: character.movement,
        healthCurrent: character.healthCurrent,
        healthMax: computeMaxWounds(toWoundsSource(character)),
        fateCurrent: character.fateCurrent,
        fateMax: character.fateMax,
        fortuneCurrent: character.fortuneCurrent,
        fortuneMax: character.fortuneMax,
        resilienceCurrent: character.resilienceCurrent,
        resilienceMax: character.resilienceMax,
        resolveCurrent: character.resolveCurrent,
        resolveMax: character.resolveMax,
        extraPoints: character.extraPoints,
        expActual: character.expActual,
        expSpent: character.expSpent,
        moneyGold: character.moneyGold,
        moneySilver: character.moneySilver,
        moneyCopper: character.moneyCopper,
        items: character.items.map((item) => ({
            id: item.id,
            name: item.name,
            quantity: item.quantity,
            priceGold: item.priceGold,
            priceSilver: item.priceSilver,
            priceCopper: item.priceCopper,
        })),
        weapons: character.weapons.map((weapon) => ({
            id: weapon.id,
            weaponId: weapon.weaponId,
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
            qualities: weapon.qualities.map(toItemQuality),
        })),
        armour: character.armour.map((piece) => ({
            id: piece.id,
            armourId: piece.armourId,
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
            worn: piece.worn,
            qualities: piece.qualities.map(toItemQuality),
        })),
    };
}

const sameName = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

/**
 * What the user can add: advanced abilities without groups (generic row, the
 * only one they have) and every named specialization of a grouped ability,
 * basic or advanced. The generic row of a basic ability is always on the sheet;
 * the generic row of a grouped ability is a placeholder, not a choice.
 */
function isAddable(specialization: {
    name: string | null;
    ability: { basic: boolean; group: boolean };
}): boolean {
    const { name, ability } = specialization;
    return name !== null || (!ability.basic && !ability.group);
}

/**
 * The generic row of a grouped ability ("Arte" with no specialization): every
 * advance in a group goes to one of its specializations (core rulebook p. 118).
 */
function isGroupGeneric(specialization: {
    name: string | null;
    ability: { group: boolean };
}): boolean {
    return specialization.name === null && specialization.ability.group;
}

/**
 * Every talent specialization but the generic row of a grouped talent
 * ("Etichetta (Gruppo)" with no specialization), which is a placeholder.
 */
function isTalentAddable(specialization: {
    name: string | null;
    talent: { group: boolean };
}): boolean {
    return specialization.name !== null || !specialization.talent.group;
}

function toTalentMax(talent: {
    maxType: string;
    maxValue: number | null;
    maxCharacteristic: NamedRef | null;
}): TalentMax {
    return {
        type: talent.maxType,
        value: talent.maxValue,
        characteristic: talent.maxCharacteristic,
    };
}

type AbilitySpecialization =
    CharacterWithSheet['abilities'][number]['specialization'];

function toAbility(
    character: CharacterWithSheet,
    specialization: AbilitySpecialization,
    advancement: number,
): CharacterAbility {
    const { ability } = specialization;
    const characteristic = character.characteristics.find(
        (c) => c.characteristicId === ability.characteristic.id,
    );
    if (!characteristic) {
        throw new Error(
            `character ${character.id} has no characteristic ${ability.characteristic.id}`,
        );
    }
    return {
        id: specialization.id,
        abilityId: ability.id,
        name: ability.name,
        specialization: specialization.name,
        basic: ability.basic,
        group: ability.group,
        characteristic: ability.characteristic,
        advancement,
        value: characteristic.value + characteristic.advancement + advancement,
    };
}

const byName = (
    a: { name: string; specialization: string | null },
    b: typeof a,
) =>
    a.name.localeCompare(b.name, 'it') ||
    (a.specialization ?? '').localeCompare(b.specialization ?? '', 'it');

/** Each characteristic starts at the fixed race value, without rolls. */
function baseCharacteristics(
    race: RaceCreationOption,
): NewCharacter['characteristics'] {
    return race.characteristics.map((c) => ({
        characteristicId: c.id,
        value: c.modifier,
        advancement: 0,
    }));
}

/** The wounds inputs of a character, as the repo loads them. */
function toWoundsSource(character: {
    race: { woundsUseStrength: boolean };
    characteristics: {
        value: number;
        advancement: number;
        characteristic: { name: string };
    }[];
    talents: {
        advancement: number;
        specialization: { talent: { name: string } };
    }[];
}): WoundsSource {
    return {
        woundsUseStrength: character.race.woundsUseStrength,
        characteristics: character.characteristics.map((c) => ({
            name: c.characteristic.name,
            value: c.value,
            advancement: c.advancement,
        })),
        talents: character.talents.map((t) => ({
            name: t.specialization.talent.name,
            advancement: t.advancement,
        })),
    };
}

export type CharactersService = ReturnType<typeof createCharactersService>;
