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

export type RaceAbility = {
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

export type RaceTalent = {
    /** talent_specializations.id */
    id: number;
    talentId: number;
    name: string;
    specialization: string | null;
    /** true when the player must pick the specialization ("qualsiasi") */
    anySpecialization: boolean;
    description: string;
};

export type RaceTalentChoice = {
    id: number;
    options: RaceTalent[];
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
    abilities: RaceAbility[];
    talents: RaceTalent[];
    talentChoices: RaceTalentChoice[];
    randomTalents: number;
};

type TalentSpecializationRow =
    RaceWithCreationDetails['talents'][number]['specialization'];

const byName = (
    a: { name: string; specialization: string | null },
    b: typeof a,
) =>
    a.name.localeCompare(b.name, 'it') ||
    (a.specialization ?? '').localeCompare(b.specialization ?? '', 'it');

export function createCharacterCreationService(raceRepo: RaceRepo) {
    return {
        getRaces: async (): Promise<RaceCreationOption[]> => {
            const races = await raceRepo.findAllWithCreationDetails();
            return races.map(toRaceCreationOption);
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
            .map(({ specialization }): RaceAbility => {
                const ability = specialization.ability;
                return {
                    id: specialization.id,
                    abilityId: ability.id,
                    name: ability.name,
                    specialization: specialization.name,
                    anySpecialization:
                        ability.group && specialization.name === null,
                    basic: ability.basic,
                    characteristic: {
                        id: ability.characteristic.id,
                        name: ability.characteristic.name,
                    },
                };
            })
            .sort(byName),
        talents: race.talents
            .map(({ specialization }) => toRaceTalent(specialization))
            .sort(byName),
        talentChoices: race.talentGroups
            .map((group) => ({
                id: group.id,
                options: group.options
                    .map(({ specialization }) => toRaceTalent(specialization))
                    .sort(byName),
            }))
            .sort((a, b) => a.id - b.id),
        randomTalents: race.randomTalents?.count ?? 0,
    };
}

function toRaceTalent(specialization: TalentSpecializationRow): RaceTalent {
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
