import {
    CareerLevelNotFoundError,
    CareerNotTakenError,
    OnlyCareerNotRemovableError,
} from '@/errors/careers.errors.js';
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
import {
    characteristicTalentBonus,
    characteristicTalentSource,
} from './characteristic-talents.js';
import type { Faith, FaithService } from './faith.service.js';
import { toItemQuality } from './item-qualities.js';
import type { Magic, MagicService } from './magic.service.js';
import {
    POOLS,
    POOL_CURRENT_FIELDS,
    type PoolsSource,
    adjustCurrentPool,
    computeMaxWounds,
    computePoolMaxes,
} from './pools.js';
import { talentAutomation } from './talent-automation.js';
import type { CharacterWeapon } from './weapons.service.js';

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

/** The career to make current, at which level. */
export type CareerChange = { careerId: number; level: number };

/** A career of the character, as in its history. */
export type CharacterCareer = {
    id: number;
    name: string;
    class: NamedRef;
    level: number;
    /** name of the level reached (e.g. Recluta) */
    levelName: string;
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
    /** what the sheet computes for it (e.g. Forzuto); null when applied by hand */
    automatic: string | null;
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
    /** what the sheet computes for it (e.g. Forzuto); null when applied by hand */
    automatic: string | null;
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
    /** woundsUseStrength: false for races whose max wounds skip SB (e.g. Halfling) */
    race: NamedRef & { woundsUseStrength: boolean };
    career: CharacterCareer;
    /** the careers taken before the current one, the latest first */
    careerHistory: CharacterCareer[];
    tier: NamedRef;
    standing: number;
    /**
     * talentBonus: +5 from talents such as Forzuto, never stored;
     * talentBonusSource: the talent giving it, null without bonus
     */
    characteristics: (NamedRef & {
        value: number;
        talentBonus: number;
        talentBonusSource: string | null;
        advancement: number;
    })[];
    abilities: CharacterAbility[];
    talents: CharacterTalent[];
    movement: number;
    healthCurrent: number;
    /** computed from characteristics and talents, never stored */
    healthMax: number;
    fate: number;
    fortuneCurrent: number;
    /** fate + advances of Fortunato, never stored */
    fortuneMax: number;
    resilience: number;
    resolveCurrent: number;
    /** resilience + advances of Risoluto, never stored */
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
    /** Sin Points: they matter only to the Blessed */
    sin: number;
    /** null unless the character has Benedizione or Invocazione */
    faith: Faith | null;
    /** null unless the character has Magia Minore, Magia Arcana or Magia del Caos */
    magic: Magic | null;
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
    faithService: Pick<FaithService, 'findForCharacter'>,
    magicService: Pick<MagicService, 'findForCharacter'>,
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
     * Runs a change that can move the max of the pools (characteristics,
     * talents, fate, resilience) and keeps their current values in line:
     * - a current value the change sets itself is capped to the new max;
     * - any other follows its max (see adjustCurrentPool).
     */
    const withPoolsAdjustment = async (
        characterId: number,
        change: (queries: CharactersQueries) => Promise<void>,
        setByChange: CharacterStatsChanges = {},
    ): Promise<void> => {
        await charactersRepo.transaction(async (queries) => {
            const before = await queries.findPools(characterId);
            await change(queries);
            const after = await queries.findPools(characterId);
            const maxBefore = computePoolMaxes(toPoolsSource(before));
            const maxAfter = computePoolMaxes(toPoolsSource(after));
            const update: CharacterStatsChanges = {};
            for (const pool of POOLS) {
                const field = POOL_CURRENT_FIELDS[pool];
                const current =
                    setByChange[field] !== undefined
                        ? Math.min(after[field], maxAfter[pool])
                        : adjustCurrentPool(
                              before[field],
                              maxBefore[pool],
                              maxAfter[pool],
                          );
                if (current !== after[field]) {
                    update[field] = current;
                }
            }
            if (Object.keys(update).length > 0) {
                await queries.updateStats(characterId, update);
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
            const specializationIds = character.talents.map(
                (t) => t.specialization.id,
            );
            const faith = await faithService.findForCharacter(
                character.id,
                specializationIds,
            );
            const magic = await magicService.findForCharacter(
                character.id,
                specializationIds,
            );
            return toCharacterSheet(
                character,
                allAbilities.filter((generic) => generic.ability.basic),
                faith,
                magic,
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
         * The max of the pools is computed, not set here: the current values
         * set are capped to it, and fate and resilience move the max of
         * fortune and resolve (see withPoolsAdjustment).
         */
        updateStats: async (
            userId: string,
            changes: CharacterStatsChanges,
        ): Promise<void> => {
            if (Object.keys(changes).length === 0) {
                throw new NothingToUpdateError();
            }
            const characterId = await findActiveCharacterId(userId);
            await withPoolsAdjustment(
                characterId,
                (queries) => queries.updateStats(characterId, changes),
                changes,
            );
        },
        /**
         * Sets the initial value and/or the advances of a characteristic.
         * The current wounds follow the max wounds (see withPoolsAdjustment);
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
            await withPoolsAdjustment(characterId, (queries) =>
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
                    automatic: talentAutomation(talent.name),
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
            await withPoolsAdjustment(characterId, (queries) =>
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
            await withPoolsAdjustment(characterId, (queries) =>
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
            await withPoolsAdjustment(characterId, (queries) =>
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
        /**
         * Makes a career the current one, at the given level: advancing in the
         * current career (same career, another level) or changing career. A
         * career taken before is resumed (its row moves on top of the history),
         * a new one is added. Tier and standing follow the new level. Nothing
         * is checked (level completed, experience) and nothing is added: the
         * player, or the master, decides.
         */
        setCareer: async (
            userId: string,
            { careerId, level }: CareerChange,
        ): Promise<void> => {
            const characterId = await findActiveCharacterId(userId);
            const status = await careersRepo.findStatus(careerId, level);
            if (!status) {
                throw new CareerLevelNotFoundError(careerId, level);
            }
            await charactersRepo.transaction(async (queries) => {
                const careers = await queries.findCareers(characterId);
                const top = Math.max(0, ...careers.map((c) => c.order));
                const taken = careers.find((c) => c.careerId === careerId);
                if (taken) {
                    await queries.updateCareer(taken.id, {
                        level,
                        // already the current career: it stays where it is
                        order: taken.order === top ? top : top + 1,
                    });
                } else {
                    await queries.addCareer({
                        characterId,
                        careerId,
                        level,
                        order: top + 1,
                    });
                }
                await queries.updateStatus(characterId, status);
            });
        },
        /**
         * Removes a career taken by mistake. A previous one only leaves the
         * history. The current one undoes the change of career: the previous
         * career becomes the current one again, at the level it had, and tier
         * and standing follow that level. The only career cannot be removed.
         * Abilities, talents and experience do not change.
         */
        removeCareer: async (
            userId: string,
            careerId: number,
        ): Promise<void> => {
            const characterId = await findActiveCharacterId(userId);
            await charactersRepo.transaction(async (queries) => {
                const careers = await queries.findCareers(characterId);
                const taken = careers.find((c) => c.careerId === careerId);
                if (!taken) {
                    throw new CareerNotTakenError(careerId);
                }
                const others = careers.filter((c) => c.id !== taken.id);
                if (others.length === 0) {
                    throw new OnlyCareerNotRemovableError(careerId);
                }
                await queries.removeCareer(taken.id);
                const previous = others.reduce((a, b) =>
                    b.order > a.order ? b : a,
                );
                if (taken.order < previous.order) {
                    // a previous career: the current one does not change
                    return;
                }
                const status = await careersRepo.findStatus(
                    previous.careerId,
                    previous.level,
                );
                if (!status) {
                    throw new CareerLevelNotFoundError(
                        previous.careerId,
                        previous.level,
                    );
                }
                await queries.updateStatus(characterId, status);
            });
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
                    fate: race.fate,
                    // no talents yet: the max fortune is the fate
                    fortuneCurrent: race.fate,
                    resilience: race.resilience,
                    resolveCurrent: race.resilience,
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
    faith: Faith | null,
    magic: Magic | null,
): CharacterSheet {
    // the current career is the last one taken
    const [current, ...previous] = character.careers
        .toSorted((a, b) => b.order - a.order)
        .map(toCharacterCareer);
    if (!current) {
        throw new Error(`character ${character.id} has no career`);
    }
    const max = computePoolMaxes(toPoolsSource(character));
    return {
        id: character.id,
        name: character.name,
        race: {
            id: character.race.id,
            name: character.race.name,
            woundsUseStrength: character.race.woundsUseStrength,
        },
        career: current,
        careerHistory: previous,
        tier: character.tier,
        standing: character.standing,
        characteristics: character.characteristics
            .toSorted((a, b) => a.characteristic.order - b.characteristic.order)
            .map((c) => ({
                id: c.characteristic.id,
                name: c.characteristic.name,
                value: c.value,
                talentBonus: characteristicTalentBonus(
                    c.characteristic.name,
                    talentNames(character),
                ),
                talentBonusSource: characteristicTalentSource(
                    c.characteristic.name,
                    talentNames(character),
                ),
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
                    automatic: talentAutomation(talent.name),
                };
            })
            .sort(byName),
        movement: character.movement,
        healthCurrent: character.healthCurrent,
        healthMax: max.health,
        fate: character.fate,
        fortuneCurrent: character.fortuneCurrent,
        fortuneMax: max.fortune,
        resilience: character.resilience,
        resolveCurrent: character.resolveCurrent,
        resolveMax: max.resolve,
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
            wielded: weapon.wielded,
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
        sin: character.sin,
        faith,
        magic,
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

function toCharacterCareer({
    career,
    level,
}: CharacterWithSheet['careers'][number]): CharacterCareer {
    const levelName = career.status.find((s) => s.level === level)?.name;
    if (levelName === undefined) {
        throw new Error(`career ${career.id} has no level ${level}`);
    }
    return {
        id: career.id,
        name: career.name,
        class: career.class,
        level,
        levelName,
    };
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
        value:
            characteristic.value +
            characteristicTalentBonus(
                characteristic.characteristic.name,
                talentNames(character),
            ) +
            characteristic.advancement +
            advancement,
    };
}

/** The talents of a character as name and advances. */
function talentNames(character: {
    talents: {
        advancement: number;
        specialization: { talent: { name: string } };
    }[];
}): { name: string; advancement: number }[] {
    return character.talents.map((t) => ({
        name: t.specialization.talent.name,
        advancement: t.advancement,
    }));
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

/** The pools inputs of a character, as the repo loads them. */
function toPoolsSource(character: {
    race: { woundsUseStrength: boolean };
    fate: number;
    resilience: number;
    characteristics: {
        value: number;
        advancement: number;
        characteristic: { name: string };
    }[];
    talents: {
        advancement: number;
        specialization: { talent: { name: string } };
    }[];
}): PoolsSource {
    return {
        woundsUseStrength: character.race.woundsUseStrength,
        fate: character.fate,
        resilience: character.resilience,
        characteristics: character.characteristics.map((c) => ({
            name: c.characteristic.name,
            value: c.value,
            advancement: c.advancement,
        })),
        talents: talentNames(character),
    };
}

export type CharactersService = ReturnType<typeof createCharactersService>;
