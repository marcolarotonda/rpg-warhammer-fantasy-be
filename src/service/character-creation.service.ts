import { CareerNotFoundError } from '@/errors/careers.errors.js';
import { RaceNotFoundError } from '@/errors/races.errors.js';
import type {
    CareerWithCreationDetails,
    CareersRepo,
    ClassWithCareers,
} from '@/repository/careers.repo.js';
import type {
    RaceRepo,
    RaceWithCreationDetails,
} from '@/repository/race.repo.js';

export type NamedRef = {
    id: number;
    name: string;
};

export type RaceCharacteristic = NamedRef & {
    modifier: number;
};

export type CreationAbility = {
    /** ability_specializations.id */
    id: number;
    abilityId: number;
    name: string;
    specialization: string | null;
    /** true when the player must pick the specialization ("qualsiasi") */
    anySpecialization: boolean;
    basic: boolean;
    characteristic: NamedRef;
};

export type CreationTalent = {
    /** talent_specializations.id */
    id: number;
    talentId: number;
    name: string;
    specialization: string | null;
    /** true when the player must pick the specialization ("qualsiasi") */
    anySpecialization: boolean;
    description: string;
};

/** Alternatives ("X o Y"): the player picks one of the options. */
export type CreationChoice<T> = {
    id: number;
    options: T[];
};

export type RaceCreationOption = {
    id: number;
    name: string;
    characteristics: RaceCharacteristic[];
    woundsUseStrength: boolean;
    fate: number;
    resilience: number;
    extraPoints: number;
    movement: number;
    abilities: CreationAbility[];
    talents: CreationTalent[];
    talentChoices: CreationChoice<CreationTalent>[];
    randomTalents: number;
};

export type CareerLevel = {
    level: number;
    name: string;
    status: { tier: string; standing: number };
    /** only the characteristics added at this level */
    characteristics: NamedRef[];
    abilities: CreationAbility[];
    abilityChoices: CreationChoice<CreationAbility>[];
    talents: CreationTalent[];
    talentChoices: CreationChoice<CreationTalent>[];
};

export type CareerCreationOption = {
    id: number;
    name: string;
    class: NamedRef;
    levels: CareerLevel[];
};

type TalentSpecializationRow =
    RaceWithCreationDetails['talents'][number]['specialization'];
type AbilitySpecializationRow =
    RaceWithCreationDetails['abilities'][number]['specialization'];

const byName = (
    a: { name: string; specialization: string | null },
    b: typeof a,
) =>
    a.name.localeCompare(b.name, 'it') ||
    (a.specialization ?? '').localeCompare(b.specialization ?? '', 'it');

export function createCharacterCreationService(
    raceRepo: RaceRepo,
    careersRepo: CareersRepo,
) {
    return {
        getRaces: async (): Promise<RaceCreationOption[]> => {
            const races = await raceRepo.findAllWithCreationDetails();
            return races.map(toRaceCreationOption);
        },
        getRace: async (raceId: number): Promise<RaceCreationOption> => {
            const race = await raceRepo.findWithCreationDetails(raceId);
            if (!race) {
                throw new RaceNotFoundError(raceId);
            }
            return toRaceCreationOption(race);
        },
        getClasses: async (): Promise<ClassWithCareers[]> => {
            return await careersRepo.findAllClassesWithCareers();
        },
        getCareer: async (careerId: number): Promise<CareerCreationOption> => {
            const career = await careersRepo.findWithCreationDetails(careerId);
            if (!career) {
                throw new CareerNotFoundError(careerId);
            }
            return toCareerCreationOption(career);
        },
    };
}

function toRaceCreationOption(
    race: RaceWithCreationDetails,
): RaceCreationOption {
    return {
        id: race.id,
        name: race.name,
        characteristics: race.characteristics
            .toSorted((a, b) => a.characteristic.order - b.characteristic.order)
            .map((rc) => ({
                id: rc.characteristic.id,
                name: rc.characteristic.name,
                modifier: rc.modifier,
            })),
        woundsUseStrength: race.woundsUseStrength,
        fate: race.fate,
        resilience: race.resilience,
        extraPoints: race.extraPoints,
        movement: race.movement,
        abilities: race.abilities
            .map(({ specialization }) => toCreationAbility(specialization))
            .sort(byName),
        talents: race.talents
            .map(({ specialization }) => toCreationTalent(specialization))
            .sort(byName),
        talentChoices: race.talentGroups
            .map((group) => ({
                id: group.id,
                options: group.options
                    .map(({ specialization }) =>
                        toCreationTalent(specialization),
                    )
                    .sort(byName),
            }))
            .sort((a, b) => a.id - b.id),
        randomTalents: race.randomTalents?.count ?? 0,
    };
}

function toCareerCreationOption(
    career: CareerWithCreationDetails,
): CareerCreationOption {
    const levels = career.status
        .toSorted((a, b) => a.level - b.level)
        .map((status): CareerLevel => {
            const abilities = splitChoices(
                career.abilities.filter((a) => a.level === status.level),
                (a) => toCreationAbility(a.specialization),
            );
            const talents = splitChoices(
                career.talents.filter((t) => t.level === status.level),
                (t) => toCreationTalent(t.specialization),
            );
            return {
                level: status.level,
                name: status.name,
                status: { tier: status.tier.name, standing: status.standing },
                characteristics: career.characteristics
                    .filter((c) => c.level === status.level)
                    .toSorted(
                        (a, b) =>
                            a.characteristic.order - b.characteristic.order,
                    )
                    .map(({ characteristic: { id, name } }) => ({ id, name })),
                abilities: abilities.fixed,
                abilityChoices: abilities.choices,
                talents: talents.fixed,
                talentChoices: talents.choices,
            };
        });

    return {
        id: career.id,
        name: career.name,
        class: { id: career.class.id, name: career.class.name },
        levels,
    };
}

/**
 * Rows sharing the same choiceGroup are alternatives: they become one
 * CreationChoice (id = choiceGroup); rows without a group are fixed.
 */
function splitChoices<
    R extends { choiceGroup: number | null },
    T extends { name: string; specialization: string | null },
>(rows: R[], map: (row: R) => T): { fixed: T[]; choices: CreationChoice<T>[] } {
    const fixed: T[] = [];
    const groups = new Map<number, T[]>();
    for (const row of rows) {
        if (row.choiceGroup === null) {
            fixed.push(map(row));
        } else {
            const options = groups.get(row.choiceGroup) ?? [];
            options.push(map(row));
            groups.set(row.choiceGroup, options);
        }
    }
    return {
        fixed: fixed.sort(byName),
        choices: [...groups]
            .map(([id, options]) => ({ id, options: options.sort(byName) }))
            .sort((a, b) => a.id - b.id),
    };
}

function toCreationAbility(
    specialization: AbilitySpecializationRow,
): CreationAbility {
    const ability = specialization.ability;
    return {
        id: specialization.id,
        abilityId: ability.id,
        name: ability.name,
        specialization: specialization.name,
        anySpecialization: ability.group && specialization.name === null,
        basic: ability.basic,
        characteristic: {
            id: ability.characteristic.id,
            name: ability.characteristic.name,
        },
    };
}

function toCreationTalent(
    specialization: TalentSpecializationRow,
): CreationTalent {
    const talent = specialization.talent;
    return {
        id: specialization.id,
        talentId: talent.id,
        name: talent.name,
        specialization: specialization.name,
        anySpecialization: talent.group && specialization.name === null,
        description: talent.description,
    };
}

export type CharacterCreationService = ReturnType<
    typeof createCharacterCreationService
>;
