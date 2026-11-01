import type { RaceWithCreationDetails } from '@/repository/race.repo.js';
import { createCharacterCreationService } from '@/service/character-creation.service.js';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mockRaceRepo = {
    findAllWithCreationDetails: vi.fn(),
};

const service = createCharacterCreationService(mockRaceRepo);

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
