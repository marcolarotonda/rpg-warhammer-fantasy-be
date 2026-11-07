import { CareerNotFoundError } from '@/errors/careers.errors.js';
import { RaceNotFoundError } from '@/errors/races.errors.js';
import type { CareerWithCreationDetails } from '@/repository/careers.repo.js';
import type { RaceWithCreationDetails } from '@/repository/race.repo.js';
import { createCharacterCreationService } from '@/service/character-creation.service.js';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mockRaceRepo = {
    findAllWithCreationDetails: vi.fn(),
    findWithCreationDetails: vi.fn(),
};

const mockCareersRepo = {
    findAllClassesWithCareers: vi.fn(),
    findWithCreationDetails: vi.fn(),
    findStatus: vi.fn(),
};

const service = createCharacterCreationService(mockRaceRepo, mockCareersRepo);

const ws = { id: 1, name: 'Abilità di Combattimento', order: 1 };
const ag = { id: 6, name: 'Agilità', order: 6 };
const int = { id: 8, name: 'Intelligenza', order: 8 };

function talentSpec(
    id: number,
    talent: { id: number; name: string; group: boolean },
    name: string | null = null,
) {
    return {
        id,
        talentId: talent.id,
        name,
        talent: {
            ...talent,
            description: `${talent.name} description`,
            maxType: 'fixed',
            maxValue: 1,
            maxCharacteristicId: null,
            tests: null,
        },
    };
}

function abilitySpec(
    id: number,
    ability: { id: number; name: string; group: boolean; basic: boolean },
    characteristic: typeof ws,
    name: string | null = null,
) {
    return {
        id,
        abilityId: ability.id,
        name,
        ability: {
            ...ability,
            characteristicId: characteristic.id,
            characteristic,
        },
    };
}

const resistente = { id: 30, name: 'Resistente', group: true };
const piccolo = { id: 31, name: 'Piccolo', group: false };
const cortese = { id: 32, name: 'Cortese', group: false };
const buonSenso = { id: 33, name: 'Buon Senso', group: false };

const raceRow: RaceWithCreationDetails = {
    id: 3,
    name: 'Halfling',
    fate: 0,
    resilience: 2,
    extraPoints: 3,
    movement: 3,
    woundsUseStrength: false,
    characteristics: [
        {
            id: 2,
            raceId: 3,
            characteristicId: ag.id,
            modifier: 20,
            characteristic: ag,
        },
        {
            id: 1,
            raceId: 3,
            characteristicId: ws.id,
            modifier: 10,
            characteristic: ws,
        },
    ],
    abilities: [
        {
            id: 1,
            raceId: 3,
            specializationId: 173,
            specialization: abilitySpec(
                173,
                { id: 26, name: 'Nascondersi', group: true, basic: true },
                ag,
            ),
        },
        {
            id: 2,
            raceId: 3,
            specializationId: 231,
            specialization: abilitySpec(
                231,
                { id: 10, name: 'Conoscenza', group: true, basic: false },
                int,
                'Reikland',
            ),
        },
        {
            id: 3,
            raceId: 3,
            specializationId: 5,
            specialization: abilitySpec(
                5,
                { id: 2, name: 'Affascinare', group: false, basic: true },
                int,
            ),
        },
    ],
    talents: [
        {
            id: 1,
            raceId: 3,
            specializationId: 300,
            specialization: talentSpec(300, resistente, 'Caos'),
        },
        {
            id: 2,
            raceId: 3,
            specializationId: 310,
            specialization: talentSpec(310, piccolo),
        },
    ],
    talentGroups: [
        {
            id: 9,
            raceId: 3,
            options: [
                {
                    id: 2,
                    raceTalentGroupId: 9,
                    specializationId: 320,
                    specialization: talentSpec(320, cortese),
                },
                {
                    id: 1,
                    raceTalentGroupId: 9,
                    specializationId: 330,
                    specialization: talentSpec(330, buonSenso),
                },
            ],
        },
    ],
    randomTalents: { id: 1, raceId: 3, count: 2 },
};

beforeEach(() => {
    vi.clearAllMocks();
});

describe('getRaces', () => {
    it('should sort the talent choice groups by id', async () => {
        const group = raceRow.talentGroups[0]!;
        mockRaceRepo.findAllWithCreationDetails.mockResolvedValue([
            {
                ...raceRow,
                talentGroups: [group, { ...group, id: 4 }],
            },
        ]);

        const [race] = await service.getRaces();

        expect(race?.talentChoices.map((c) => c.id)).toEqual([4, 9]);
    });

    it('should put the entry without specialization first among the same name', async () => {
        const hide = { id: 26, name: 'Nascondersi', group: true, basic: true };
        mockRaceRepo.findAllWithCreationDetails.mockResolvedValue([
            {
                ...raceRow,
                abilities: [
                    {
                        id: 1,
                        raceId: 3,
                        specializationId: 174,
                        specialization: abilitySpec(174, hide, ag, 'Urbano'),
                    },
                    {
                        id: 2,
                        raceId: 3,
                        specializationId: 173,
                        specialization: abilitySpec(173, hide, ag),
                    },
                    {
                        id: 3,
                        raceId: 3,
                        specializationId: 175,
                        specialization: abilitySpec(175, hide, ag, 'Rurale'),
                    },
                ],
            },
        ]);

        const [race] = await service.getRaces();

        expect(race?.abilities.map((a) => a.specialization)).toEqual([
            null,
            'Rurale',
            'Urbano',
        ]);
    });

    it('should map a race to its creation option', async () => {
        mockRaceRepo.findAllWithCreationDetails.mockResolvedValue([raceRow]);

        const [race] = await service.getRaces();

        expect(race).toEqual({
            id: 3,
            name: 'Halfling',
            characteristics: [
                { id: ws.id, name: ws.name, modifier: 10 },
                { id: ag.id, name: ag.name, modifier: 20 },
            ],
            woundsUseStrength: false,
            fate: 0,
            resilience: 2,
            extraPoints: 3,
            movement: 3,
            abilities: [
                {
                    id: 5,
                    abilityId: 2,
                    name: 'Affascinare',
                    specialization: null,
                    anySpecialization: false,
                    basic: true,
                    characteristic: { id: int.id, name: int.name },
                },
                {
                    id: 231,
                    abilityId: 10,
                    name: 'Conoscenza',
                    specialization: 'Reikland',
                    anySpecialization: false,
                    basic: false,
                    characteristic: { id: int.id, name: int.name },
                },
                {
                    id: 173,
                    abilityId: 26,
                    name: 'Nascondersi',
                    specialization: null,
                    anySpecialization: true,
                    basic: true,
                    characteristic: { id: ag.id, name: ag.name },
                },
            ],
            talents: [
                {
                    id: 310,
                    talentId: 31,
                    name: 'Piccolo',
                    specialization: null,
                    anySpecialization: false,
                    description: 'Piccolo description',
                },
                {
                    id: 300,
                    talentId: 30,
                    name: 'Resistente',
                    specialization: 'Caos',
                    anySpecialization: false,
                    description: 'Resistente description',
                },
            ],
            talentChoices: [
                {
                    id: 9,
                    options: [
                        expect.objectContaining({
                            id: 330,
                            name: 'Buon Senso',
                        }),
                        expect.objectContaining({ id: 320, name: 'Cortese' }),
                    ],
                },
            ],
            randomTalents: 2,
        });
        expect(mockRaceRepo.findAllWithCreationDetails).toHaveBeenCalledOnce();
    });

    it('should default randomTalents to 0 when the race has none', async () => {
        mockRaceRepo.findAllWithCreationDetails.mockResolvedValue([
            { ...raceRow, randomTalents: null },
        ]);

        const [race] = await service.getRaces();

        expect(race?.randomTalents).toBe(0);
    });

    it('should flag a group talent without specialization as anySpecialization', async () => {
        mockRaceRepo.findAllWithCreationDetails.mockResolvedValue([
            {
                ...raceRow,
                talents: [
                    {
                        id: 1,
                        raceId: 3,
                        specializationId: 301,
                        specialization: talentSpec(301, resistente),
                    },
                ],
            },
        ]);

        const [race] = await service.getRaces();

        expect(race?.talents[0]?.anySpecialization).toBe(true);
    });

    it('should return an empty list when there are no races', async () => {
        mockRaceRepo.findAllWithCreationDetails.mockResolvedValue([]);
        await expect(service.getRaces()).resolves.toEqual([]);
    });
});

const suonare = { id: 50, name: 'Suonare', group: true, basic: false };
const schivare = { id: 51, name: 'Schivare', group: false, basic: true };
const guerrieroNato = { id: 60, name: 'Guerriero Nato', group: false };
const tiratore = { id: 61, name: 'Tiratore', group: false };
const silver = { id: 2, name: 'Argento', order: 1 };

function careerRow(
    rows: Pick<CareerWithCreationDetails, 'abilities' | 'talents'>,
): CareerWithCreationDetails {
    return {
        id: 55,
        name: 'Soldato',
        classId: 7,
        class: { id: 7, name: 'Guerrieri' },
        // inserted out of order on purpose: output must follow `level`
        status: [
            {
                id: 2,
                careerId: 55,
                level: 2,
                tierId: silver.id,
                standing: 3,
                name: 'Soldato',
                tier: silver,
            },
            {
                id: 1,
                careerId: 55,
                level: 1,
                tierId: silver.id,
                standing: 1,
                name: 'Recluta',
                tier: silver,
            },
        ],
        characteristics: [
            {
                id: 2,
                careerId: 55,
                characteristicId: int.id,
                level: 1,
                characteristic: int,
            },
            {
                id: 1,
                careerId: 55,
                characteristicId: ws.id,
                level: 1,
                characteristic: ws,
            },
            {
                id: 3,
                careerId: 55,
                characteristicId: ag.id,
                level: 2,
                characteristic: ag,
            },
        ],
        ...rows,
    };
}

describe('getClasses', () => {
    it('should return the classes from the repo', async () => {
        const classes = [
            {
                id: 7,
                name: 'Guerrieri',
                careers: [{ id: 55, name: 'Soldato' }],
            },
        ];
        mockCareersRepo.findAllClassesWithCareers.mockResolvedValue(classes);
        await expect(service.getClasses()).resolves.toEqual(classes);
    });
});

describe('getCareer', () => {
    it('should throw CareerNotFoundError when the career does not exist', async () => {
        mockCareersRepo.findWithCreationDetails.mockResolvedValue(undefined);
        await expect(service.getCareer(999)).rejects.toThrow(
            CareerNotFoundError,
        );
    });

    it('should map a career to its levels', async () => {
        mockCareersRepo.findWithCreationDetails.mockResolvedValue(
            careerRow({
                abilities: [
                    {
                        id: 1,
                        careerId: 55,
                        specializationId: 501,
                        level: 1,
                        choiceGroup: null,
                        specialization: abilitySpec(501, schivare, ag),
                    },
                ],
                talents: [
                    {
                        id: 1,
                        careerId: 55,
                        specializationId: 601,
                        level: 2,
                        choiceGroup: null,
                        specialization: talentSpec(601, guerrieroNato),
                    },
                ],
            }),
        );

        const career = await service.getCareer(55);

        expect(mockCareersRepo.findWithCreationDetails).toHaveBeenCalledWith(
            55,
        );
        expect(career).toEqual({
            id: 55,
            name: 'Soldato',
            class: { id: 7, name: 'Guerrieri' },
            levels: [
                {
                    level: 1,
                    name: 'Recluta',
                    status: { tier: 'Argento', standing: 1 },
                    characteristics: [
                        { id: ws.id, name: ws.name },
                        { id: int.id, name: int.name },
                    ],
                    abilities: [
                        {
                            id: 501,
                            abilityId: schivare.id,
                            name: 'Schivare',
                            specialization: null,
                            anySpecialization: false,
                            basic: true,
                            characteristic: { id: ag.id, name: ag.name },
                        },
                    ],
                    abilityChoices: [],
                    talents: [],
                    talentChoices: [],
                },
                {
                    level: 2,
                    name: 'Soldato',
                    status: { tier: 'Argento', standing: 3 },
                    characteristics: [{ id: ag.id, name: ag.name }],
                    abilities: [],
                    abilityChoices: [],
                    talents: [
                        {
                            id: 601,
                            talentId: guerrieroNato.id,
                            name: 'Guerriero Nato',
                            specialization: null,
                            anySpecialization: false,
                            description: 'Guerriero Nato description',
                        },
                    ],
                    talentChoices: [],
                },
            ],
        });
    });

    it('should group rows with the same choiceGroup into choices', async () => {
        mockCareersRepo.findWithCreationDetails.mockResolvedValue(
            careerRow({
                abilities: [
                    {
                        id: 1,
                        careerId: 55,
                        specializationId: 502,
                        level: 1,
                        choiceGroup: 1,
                        specialization: abilitySpec(
                            502,
                            suonare,
                            ws,
                            'Tamburo',
                        ),
                    },
                    {
                        id: 2,
                        careerId: 55,
                        specializationId: 503,
                        level: 1,
                        choiceGroup: 1,
                        specialization: abilitySpec(
                            503,
                            suonare,
                            ws,
                            'Fiffaro',
                        ),
                    },
                ],
                talents: [
                    {
                        id: 1,
                        careerId: 55,
                        specializationId: 611,
                        level: 1,
                        choiceGroup: 2,
                        specialization: talentSpec(611, tiratore),
                    },
                    {
                        id: 2,
                        careerId: 55,
                        specializationId: 601,
                        level: 1,
                        choiceGroup: 1,
                        specialization: talentSpec(601, guerrieroNato),
                    },
                ],
            }),
        );

        const [level1] = (await service.getCareer(55)).levels;

        expect(level1?.abilities).toEqual([]);
        expect(
            level1?.abilityChoices.map((c) => ({
                id: c.id,
                options: c.options.map((o) => o.specialization),
            })),
        ).toEqual([{ id: 1, options: ['Fiffaro', 'Tamburo'] }]);
        expect(level1?.talents).toEqual([]);
        expect(
            level1?.talentChoices.map((c) => ({
                id: c.id,
                options: c.options.map((o) => o.name),
            })),
        ).toEqual([
            { id: 1, options: ['Guerriero Nato'] },
            { id: 2, options: ['Tiratore'] },
        ]);
    });

    it('should flag a group ability without specialization as anySpecialization', async () => {
        mockCareersRepo.findWithCreationDetails.mockResolvedValue(
            careerRow({
                abilities: [
                    {
                        id: 1,
                        careerId: 55,
                        specializationId: 504,
                        level: 2,
                        choiceGroup: null,
                        specialization: abilitySpec(504, suonare, ws),
                    },
                ],
                talents: [],
            }),
        );

        const [, level2] = (await service.getCareer(55)).levels;

        expect(level2?.abilities[0]?.anySpecialization).toBe(true);
    });
});

describe('getRace', () => {
    it('should map the race to its creation option', async () => {
        mockRaceRepo.findWithCreationDetails.mockResolvedValue(raceRow);

        const race = await service.getRace(3);

        expect(race).toEqual((await mapAll())[0]);
        expect(mockRaceRepo.findWithCreationDetails).toHaveBeenCalledWith(3);
    });

    it('should throw RaceNotFoundError when the race does not exist', async () => {
        mockRaceRepo.findWithCreationDetails.mockResolvedValue(undefined);

        await expect(service.getRace(99)).rejects.toThrow(RaceNotFoundError);
    });

    async function mapAll() {
        mockRaceRepo.findAllWithCreationDetails.mockResolvedValue([raceRow]);
        return service.getRaces();
    }
});
