import { InvalidCharacterCreationError } from '@/errors/characters.errors.js';
import type { CharacterWithSheet } from '@/repository/characters.repo.js';
import type {
    CareerCreationOption,
    RaceCreationOption,
} from '@/service/character-creation.service.js';
import { createCharactersService } from '@/service/characters.service.js';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mockUsersRepo = {
    createUser: vi.fn(),
    findByUserId: vi.fn(),
};

const mockCharactersRepo = {
    findActiveWithSheet: vi.fn(),
    hasActiveCharacter: vi.fn(),
    nameExists: vi.fn(),
    create: vi.fn(),
};

const mockCareersRepo = {
    findAllClassesWithCareers: vi.fn(),
    findWithCreationDetails: vi.fn(),
    findStatus: vi.fn(),
};

const mockAbilitiesRepo = {
    findAllGeneric: vi.fn(),
};

const mockCharacterCreationService = {
    getRaces: vi.fn(),
    getRace: vi.fn(),
    getClasses: vi.fn(),
    getCareer: vi.fn(),
};

const service = createCharactersService(
    mockUsersRepo,
    mockCharactersRepo,
    mockCareersRepo,
    mockAbilitiesRepo,
    mockCharacterCreationService,
);

const ws = { id: 1, name: 'Abilità di Combattimento', order: 0 };
const t = { id: 4, name: 'Resistenza', order: 3 };

const race: RaceCreationOption = {
    id: 1,
    name: 'Umano',
    characteristics: [
        { id: 3, name: 'Forza', modifier: 20 },
        { id: 4, name: 'Resistenza', modifier: 20 },
        { id: 9, name: 'Volontà', modifier: 20 },
    ],
    woundsUseStrength: true,
    fate: 2,
    resilience: 1,
    extraPoints: 3,
    movement: 4,
    abilities: [],
    talents: [],
    talentChoices: [],
    randomTalents: 0,
};

const career: CareerCreationOption = {
    id: 12,
    name: 'Soldato',
    class: { id: 7, name: 'Guerrieri' },
    levels: [],
};

function ability(id: number, name: string, specialization: string | null) {
    return {
        id: 100 + id,
        characterId: 10,
        specializationId: id,
        advancement: 0,
        specialization: {
            id,
            abilityId: id,
            name: specialization,
            ability: {
                id,
                name,
                basic: true,
                group: specialization !== null,
                characteristicId: ws.id,
                characteristic: { id: ws.id, name: ws.name },
            },
        },
    };
}

function talent(id: number, name: string, specialization: string | null) {
    return {
        id: 200 + id,
        characterId: 10,
        specializationId: id,
        advancement: 1,
        specialization: {
            id,
            talentId: id,
            name: specialization,
            talent: {
                id,
                name,
                description: `${name} description`,
                group: specialization !== null,
                maxType: 'unlimited',
                maxValue: null,
                maxCharacteristicId: null,
                tests: null,
                maxCharacteristic: null,
            },
        },
    };
}

function sheetRow(
    changes: Partial<CharacterWithSheet> = {},
): CharacterWithSheet {
    return {
        id: 10,
        userId: 1,
        name: 'Hans',
        active: true,
        raceId: race.id,
        expActual: 0,
        expSpent: 0,
        expTotal: 0,
        moneyCopper: 0,
        moneySilver: 0,
        moneyGold: 0,
        movement: 4,
        healthCurrent: 8,
        healthMax: 8,
        fateCurrent: 2,
        fateMax: 2,
        fortuneCurrent: 2,
        fortuneMax: 2,
        resilienceCurrent: 1,
        resilienceMax: 1,
        resolveCurrent: 1,
        resolveMax: 1,
        extraPoints: 3,
        tierId: 2,
        standing: 1,
        race: { id: race.id, name: race.name },
        tier: { id: 2, name: 'Argento' },
        characteristics: [
            {
                id: 1,
                characterId: 10,
                characteristicId: t.id,
                value: 20,
                advancement: 0,
                characteristic: t,
            },
            {
                id: 2,
                characterId: 10,
                characteristicId: ws.id,
                value: 30,
                advancement: 2,
                characteristic: ws,
            },
        ],
        abilities: [],
        talents: [],
        careers: [
            {
                id: 1,
                characterId: 10,
                careerId: career.id,
                level: 1,
                order: 1,
                career: {
                    id: career.id,
                    name: career.name,
                    class: career.class,
                    status: [{ level: 1, name: 'Recluta' }],
                },
            },
        ],
        ...changes,
    };
}

beforeEach(() => {
    vi.resetAllMocks();
    mockAbilitiesRepo.findAllGeneric.mockResolvedValue([]);
    mockUsersRepo.findByUserId.mockResolvedValue({
        id: 1,
        userId: 'userId',
        roles: ['player'],
    });
});

describe('createCharacter', () => {
    const input = { name: 'Hans', raceId: race.id, careerId: career.id };

    beforeEach(() => {
        mockCharactersRepo.hasActiveCharacter.mockResolvedValue(false);
        mockCharactersRepo.nameExists.mockResolvedValue(false);
        mockCharacterCreationService.getRace.mockResolvedValue(race);
        mockCharacterCreationService.getCareer.mockResolvedValue(career);
        mockCareersRepo.findStatus.mockResolvedValue({
            tierId: 2,
            standing: 1,
        });
    });

    it('throws when the career has no first level', async () => {
        mockCareersRepo.findStatus.mockResolvedValue(undefined);

        const creation = service.createCharacter('userId', input);

        await expect(creation).rejects.toThrow(InvalidCharacterCreationError);
        await expect(creation).rejects.toThrow('has no first level');
        expect(mockCareersRepo.findStatus).toHaveBeenCalledWith(career.id, 1);
        expect(mockCharactersRepo.create).not.toHaveBeenCalled();
    });

    it('throws when the race lacks a characteristic of the wounds', async () => {
        mockCharacterCreationService.getRace.mockResolvedValue({
            ...race,
            characteristics: race.characteristics.filter(
                (c) => c.name !== 'Volontà',
            ),
        });

        await expect(service.createCharacter('userId', input)).rejects.toThrow(
            'characteristic Volontà not found',
        );
        expect(mockCharactersRepo.create).not.toHaveBeenCalled();
    });

    it('computes the wounds from the race values', async () => {
        await service.createCharacter('userId', input);

        // SB 2 + 2 × TB 2 + WPB 2
        expect(mockCharactersRepo.create).toHaveBeenCalledWith(
            expect.objectContaining({
                character: expect.objectContaining({
                    healthCurrent: 8,
                    healthMax: 8,
                }),
            }),
        );
    });
});

describe('findActiveByUserId', () => {
    it('maps the sheet, with the characteristics in their order', async () => {
        mockCharactersRepo.findActiveWithSheet.mockResolvedValue(sheetRow());

        const sheet = await service.findActiveByUserId('userId');

        expect(mockCharactersRepo.findActiveWithSheet).toHaveBeenCalledWith(1);
        expect(sheet.characteristics).toEqual([
            { id: ws.id, name: ws.name, value: 30, advancement: 2 },
            { id: t.id, name: t.name, value: 20, advancement: 0 },
        ]);
        expect(sheet.career).toEqual({
            id: career.id,
            name: career.name,
            class: career.class,
            level: 1,
            levelName: 'Recluta',
        });
    });

    it('sorts abilities by name, then specialization', async () => {
        mockCharactersRepo.findActiveWithSheet.mockResolvedValue(
            sheetRow({
                abilities: [
                    ability(3, 'Lingua', 'Bretone'),
                    ability(2, 'Lingua', null),
                    ability(1, 'Atletica', null),
                    ability(4, 'Lingua', 'Arabo'),
                ],
            }),
        );

        const { abilities } = await service.findActiveByUserId('userId');

        expect(abilities.map((a) => [a.name, a.specialization])).toEqual([
            ['Atletica', null],
            ['Lingua', null],
            ['Lingua', 'Arabo'],
            ['Lingua', 'Bretone'],
        ]);
        // characteristic 30 + 2 advances, no ability advances
        expect(abilities[0]!.value).toBe(32);
    });

    it('adds the generic row of every ability the character does not own', async () => {
        const owned = ability(3, 'Lingua', 'Bretone');
        owned.advancement = 5;
        mockCharactersRepo.findActiveWithSheet.mockResolvedValue(
            sheetRow({ abilities: [owned] }),
        );
        mockAbilitiesRepo.findAllGeneric.mockResolvedValue([
            ability(1, 'Atletica', null).specialization,
            // owned through a specialization: its generic row is skipped
            { ...ability(3, 'Lingua', null).specialization, id: 30 },
            ability(2, 'Freddezza', null).specialization,
        ]);

        const { abilities } = await service.findActiveByUserId('userId');

        expect(
            abilities.map((a) => [a.name, a.specialization, a.advancement]),
        ).toEqual([
            ['Atletica', null, 0],
            ['Freddezza', null, 0],
            ['Lingua', 'Bretone', 5],
        ]);
        // characteristic 30 + 2 advances, no ability advances
        expect(abilities[0]!.value).toBe(32);
    });

    it('sorts talents by name, then specialization', async () => {
        mockCharactersRepo.findActiveWithSheet.mockResolvedValue(
            sheetRow({
                talents: [
                    talent(2, 'Senso Acuto', 'Vista'),
                    talent(1, 'Senso Acuto', 'Gusto'),
                    talent(3, 'Fortunato', null),
                ],
            }),
        );

        const { talents } = await service.findActiveByUserId('userId');

        expect(talents.map((a) => [a.name, a.specialization])).toEqual([
            ['Fortunato', null],
            ['Senso Acuto', 'Gusto'],
            ['Senso Acuto', 'Vista'],
        ]);
    });

    it('throws when the character has no career', async () => {
        mockCharactersRepo.findActiveWithSheet.mockResolvedValue(
            sheetRow({ careers: [] }),
        );

        await expect(service.findActiveByUserId('userId')).rejects.toThrow(
            'character 10 has no career',
        );
    });

    it('throws when the career has no status for the level', async () => {
        const row = sheetRow();
        row.careers[0]!.level = 2;
        mockCharactersRepo.findActiveWithSheet.mockResolvedValue(row);

        await expect(service.findActiveByUserId('userId')).rejects.toThrow(
            'career 12 has no level 2',
        );
    });

    it('throws when the character lacks the characteristic of an ability', async () => {
        const owned = ability(1, 'Atletica', null);
        owned.specialization.ability.characteristic = {
            id: 6,
            name: 'Agilità',
        };
        mockCharactersRepo.findActiveWithSheet.mockResolvedValue(
            sheetRow({ abilities: [owned] }),
        );

        await expect(service.findActiveByUserId('userId')).rejects.toThrow(
            'character 10 has no characteristic 6',
        );
    });
});
