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
    ActiveCharacterNotFoundError,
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
    transaction: vi.fn(),
    findPools: vi.fn(),
    findActiveWithSheet: vi.fn(),
    hasActiveCharacter: vi.fn(),
    nameExists: vi.fn(),
    create: vi.fn(),
    findActiveId: vi.fn(),
    findAllActiveWithCharacteristics: vi.fn(),
    findAbilitySpecializationIds: vi.fn(),
    addAbility: vi.fn(),
    findCharacteristic: vi.fn(),
    updateCharacteristic: vi.fn(),
    updateStats: vi.fn(),
    removeAbility: vi.fn(),
    setAbilityAdvancement: vi.fn(),
    findTalentSpecializationIds: vi.fn(),
    addTalent: vi.fn(),
    setTalentAdvancement: vi.fn(),
    removeTalent: vi.fn(),
    deactivate: vi.fn(),
    findItems: vi.fn(),
    addItem: vi.fn(),
    updateItem: vi.fn(),
    removeItem: vi.fn(),
    findCareers: vi.fn(),
    addCareer: vi.fn(),
    updateCareer: vi.fn(),
    removeCareer: vi.fn(),
    updateStatus: vi.fn(),
};

const mockCareersRepo = {
    findAllClassesWithCareers: vi.fn(),
    findWithCreationDetails: vi.fn(),
    findStatus: vi.fn(),
};

const mockAbilitiesRepo = {
    findAllGeneric: vi.fn(),
    findAllSpecializations: vi.fn(),
    findSpecialization: vi.fn(),
};

const mockTalentsRepo = {
    findAllSpecializations: vi.fn(),
    findSpecialization: vi.fn(),
};

const mockCharacterCreationService = {
    getRaces: vi.fn(),
    getRace: vi.fn(),
    getClasses: vi.fn(),
    getCareer: vi.fn(),
};

const mockFaithService = {
    findForCharacter: vi.fn(),
};

const mockMagicService = {
    findForCharacter: vi.fn(),
};

const service = createCharactersService(
    mockUsersRepo,
    mockCharactersRepo,
    mockCareersRepo,
    mockAbilitiesRepo,
    mockTalentsRepo,
    mockCharacterCreationService,
    mockFaithService,
    mockMagicService,
);

const ws = { id: 1, name: 'Abilità di Combattimento', order: 0 };
const s = { id: 3, name: 'Forza', order: 2 };
const t = { id: 4, name: 'Resistenza', order: 3 };
const wp = { id: 9, name: 'Volontà', order: 8 };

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

function ability(
    id: number,
    name: string,
    specialization: string | null,
    { basic = true, group = specialization !== null } = {},
) {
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
                basic,
                group,
                characteristicId: ws.id,
                characteristic: { id: ws.id, name: ws.name },
            },
        },
    };
}

function talent(
    id: number,
    name: string,
    specialization: string | null,
    { group = specialization !== null } = {},
) {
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
                group,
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
        moneyCopper: 0,
        moneySilver: 0,
        moneyGold: 0,
        items: [],
        weapons: [],
        armour: [],
        movement: 4,
        healthCurrent: 8,
        fate: 2,
        fortuneCurrent: 2,
        resilience: 1,
        resolveCurrent: 1,
        extraPoints: 3,
        tierId: 2,
        standing: 1,
        sin: 0,
        race: { id: race.id, name: race.name, woundsUseStrength: true },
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
            {
                id: 3,
                characterId: 10,
                characteristicId: s.id,
                value: 20,
                advancement: 0,
                characteristic: s,
            },
            {
                id: 4,
                characterId: 10,
                characteristicId: wp.id,
                value: 20,
                advancement: 0,
                characteristic: wp,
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

/**
 * What findPools returns: TB 2 and the given talents, so max wounds 8 + 2 per
 * Gagliardo; max fortune = fate + Fortunato, max resolve = resilience + Risoluto.
 */
function poolsRow(
    {
        toughness = 20,
        healthCurrent = 8,
        fate = 2,
        fortuneCurrent = 2,
        resilience = 1,
        resolveCurrent = 1,
    } = {},
    talents: { name: string; advancement: number }[] = [],
) {
    return {
        healthCurrent,
        fate,
        fortuneCurrent,
        resilience,
        resolveCurrent,
        race: { woundsUseStrength: true },
        characteristics: [
            { value: 20, advancement: 0, characteristic: { name: 'Forza' } },
            {
                value: toughness,
                advancement: 0,
                characteristic: { name: 'Resistenza' },
            },
            { value: 20, advancement: 0, characteristic: { name: 'Volontà' } },
        ],
        talents: talents.map(({ name, advancement }) => ({
            advancement,
            specialization: { talent: { name } },
        })),
    };
}

beforeEach(() => {
    vi.resetAllMocks();
    mockCharactersRepo.transaction.mockImplementation(
        (fn: (queries: typeof mockCharactersRepo) => Promise<unknown>) =>
            fn(mockCharactersRepo),
    );
    // the max of the pools do not move unless a test says otherwise
    mockCharactersRepo.findPools.mockResolvedValue(poolsRow());
    mockAbilitiesRepo.findAllGeneric.mockResolvedValue([]);
    mockFaithService.findForCharacter.mockResolvedValue(null);
    mockMagicService.findForCharacter.mockResolvedValue(null);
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
        // derived by the client from expActual + expSpent
        expect(sheet).not.toHaveProperty('expTotal');
        expect(sheet.characteristics).toEqual([
            {
                id: ws.id,
                name: ws.name,
                value: 30,
                talentBonus: 0,
                talentBonusSource: null,
                advancement: 2,
            },
            {
                id: s.id,
                name: s.name,
                value: 20,
                talentBonus: 0,
                talentBonusSource: null,
                advancement: 0,
            },
            {
                id: t.id,
                name: t.name,
                value: 20,
                talentBonus: 0,
                talentBonusSource: null,
                advancement: 0,
            },
            {
                id: wp.id,
                name: wp.name,
                value: 20,
                talentBonus: 0,
                talentBonusSource: null,
                advancement: 0,
            },
        ]);
        expect(sheet.race).toEqual({
            id: race.id,
            name: race.name,
            woundsUseStrength: true,
        });
        expect(sheet.career).toEqual({
            id: career.id,
            name: career.name,
            class: career.class,
            level: 1,
            levelName: 'Recluta',
        });
    });

    it('takes the faith from the talents, with the Sin Points', async () => {
        const faith = {
            blessing: {
                cult: { id: 1, name: 'Sigmar' },
                blessings: [],
            },
            invocation: null,
        };
        mockFaithService.findForCharacter.mockResolvedValue(faith);
        mockCharactersRepo.findActiveWithSheet.mockResolvedValue(
            sheetRow({
                sin: 2,
                talents: [talent(6, 'Benedizione (Sapere Divino)', 'Sigmar')],
            }),
        );

        const sheet = await service.findActiveByUserId('userId');

        expect(mockFaithService.findForCharacter).toHaveBeenCalledWith(10, [6]);
        expect(sheet.faith).toEqual(faith);
        expect(sheet.sin).toBe(2);
    });

    it('takes the magic from the talents', async () => {
        const magic = { minor: [], arcane: null, lores: [] };
        mockMagicService.findForCharacter.mockResolvedValue(magic);
        mockCharactersRepo.findActiveWithSheet.mockResolvedValue(
            sheetRow({ talents: [talent(8, 'Magia Minore', null)] }),
        );

        const sheet = await service.findActiveByUserId('userId');

        expect(mockMagicService.findForCharacter).toHaveBeenCalledWith(10, [8]);
        expect(sheet.magic).toEqual(magic);
    });

    it('adds the +5 talents to the characteristic and its abilities', async () => {
        mockCharactersRepo.findActiveWithSheet.mockResolvedValue(
            sheetRow({
                talents: [talent(6, 'Guerriero Nato', null)],
                abilities: [ability(1, 'Mischia', null)],
            }),
        );

        const sheet = await service.findActiveByUserId('userId');

        expect(sheet.characteristics[0]).toMatchObject({
            name: ws.name,
            value: 30,
            talentBonus: 5,
            talentBonusSource: 'Guerriero Nato',
        });
        expect(sheet.talents[0]?.automatic).toBe(
            '+5 a Abilità di Combattimento: già incluso nel Totale della caratteristica',
        );
        // 30 + 5 + 2 advances of the characteristic
        expect(sheet.abilities.find((a) => a.name === 'Mischia')?.value).toBe(
            37,
        );
    });

    it('splits the current career from the history, the latest first', async () => {
        const row = (
            id: number,
            name: string,
            level: number,
            order: number,
        ): CharacterWithSheet['careers'][number] => ({
            id,
            characterId: 10,
            careerId: id,
            level,
            order,
            career: {
                id,
                name,
                class: career.class,
                status: [
                    { level: 1, name: `${name} 1` },
                    { level: 2, name: `${name} 2` },
                ],
            },
        });
        mockCharactersRepo.findActiveWithSheet.mockResolvedValue(
            sheetRow({
                careers: [
                    row(1, 'Soldato', 2, 1),
                    row(3, 'Mercenario', 1, 3),
                    row(2, 'Bravaccio', 1, 2),
                ],
            }),
        );

        const sheet = await service.findActiveByUserId('userId');

        expect(sheet.career).toEqual({
            id: 3,
            name: 'Mercenario',
            class: career.class,
            level: 1,
            levelName: 'Mercenario 1',
        });
        expect(sheet.careerHistory.map((c) => [c.name, c.levelName])).toEqual([
            ['Bravaccio', 'Bravaccio 1'],
            ['Soldato', 'Soldato 2'],
        ]);
    });

    it('computes the max wounds, with Gagliardo', async () => {
        const hardy = { ...talent(5, 'Gagliardo', null), advancement: 2 };
        mockCharactersRepo.findActiveWithSheet.mockResolvedValue(
            sheetRow({ talents: [hardy] }),
        );

        const sheet = await service.findActiveByUserId('userId');

        // SB 2 + 2 × TB 2 + WPB 2 + 2 × TB 2
        expect(sheet.healthMax).toBe(12);
        expect(sheet.healthCurrent).toBe(8);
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

    it('adds the generic row of every basic ability the character does not own', async () => {
        const owned = ability(3, 'Lingua', 'Bretone');
        owned.advancement = 5;
        const ownedGeneric = ability(6, 'Mischia', null);
        ownedGeneric.advancement = 2;
        mockCharactersRepo.findActiveWithSheet.mockResolvedValue(
            sheetRow({ abilities: [owned, ownedGeneric] }),
        );
        mockAbilitiesRepo.findAllGeneric.mockResolvedValue([
            ability(1, 'Atletica', null).specialization,
            // owned through a specialization only: its generic row stays
            { ...ability(3, 'Lingua', null).specialization, id: 30 },
            // the generic row itself is owned: not repeated
            ability(6, 'Mischia', null).specialization,
            ability(2, 'Freddezza', null).specialization,
            // advanced: on the sheet only once added
            ability(5, 'Guarire', null, { basic: false }).specialization,
        ]);

        const { abilities } = await service.findActiveByUserId('userId');

        expect(
            abilities.map((a) => [a.name, a.specialization, a.advancement]),
        ).toEqual([
            ['Atletica', null, 0],
            ['Freddezza', null, 0],
            ['Lingua', null, 0],
            ['Lingua', 'Bretone', 5],
            ['Mischia', null, 2],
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

describe('findAvailableAbilities', () => {
    beforeEach(() => {
        mockCharactersRepo.findActiveId.mockResolvedValue(10);
        mockCharactersRepo.findAbilitySpecializationIds.mockResolvedValue([]);
    });

    it('lists advanced abilities and named specializations, without the owned ones', async () => {
        mockCharactersRepo.findAbilitySpecializationIds.mockResolvedValue([4]);
        mockAbilitiesRepo.findAllSpecializations.mockResolvedValue([
            // basic, generic: always on the sheet
            ability(1, 'Atletica', null).specialization,
            // grouped, generic: a placeholder
            ability(2, 'Mischia', null, { group: true }).specialization,
            ability(3, 'Mischia', 'Scherma').specialization,
            // owned
            ability(4, 'Mischia', 'Rissa').specialization,
            ability(5, 'Guarire', null, { basic: false }).specialization,
            ability(6, 'Lingua', null, { basic: false, group: true })
                .specialization,
            ability(7, 'Lingua', 'Bretone', { basic: false }).specialization,
        ]);

        const available = await service.findAvailableAbilities('userId');

        expect(mockCharactersRepo.findActiveId).toHaveBeenCalledWith(1);
        expect(
            mockCharactersRepo.findAbilitySpecializationIds,
        ).toHaveBeenCalledWith(10);
        expect(available.map((a) => [a.id, a.name, a.specialization])).toEqual([
            [5, 'Guarire', null],
            [7, 'Lingua', 'Bretone'],
            [3, 'Mischia', 'Scherma'],
        ]);
        expect(available[2]).toEqual({
            id: 3,
            abilityId: 3,
            name: 'Mischia',
            specialization: 'Scherma',
            basic: true,
            group: true,
            characteristic: { id: ws.id, name: ws.name },
        });
    });

    it('throws when the user has no active character', async () => {
        mockCharactersRepo.findActiveId.mockResolvedValue(undefined);

        await expect(service.findAvailableAbilities('userId')).rejects.toThrow(
            ActiveCharacterNotFoundError,
        );
    });
});

describe('addAbility', () => {
    beforeEach(() => {
        mockCharactersRepo.findActiveId.mockResolvedValue(10);
        mockCharactersRepo.findAbilitySpecializationIds.mockResolvedValue([]);
    });

    it('adds the specialization to the active character', async () => {
        mockAbilitiesRepo.findSpecialization.mockResolvedValue(
            ability(3, 'Mischia', 'Scherma').specialization,
        );

        await service.addAbility('userId', 3);

        expect(mockAbilitiesRepo.findSpecialization).toHaveBeenCalledWith(3);
        expect(mockCharactersRepo.addAbility).toHaveBeenCalledWith(10, 3);
    });

    it('throws when the user has no active character', async () => {
        mockCharactersRepo.findActiveId.mockResolvedValue(undefined);

        await expect(service.addAbility('userId', 3)).rejects.toThrow(
            ActiveCharacterNotFoundError,
        );
        expect(mockCharactersRepo.addAbility).not.toHaveBeenCalled();
    });

    it('throws when the specialization does not exist', async () => {
        mockAbilitiesRepo.findSpecialization.mockResolvedValue(undefined);

        await expect(service.addAbility('userId', 3)).rejects.toThrow(
            AbilitySpecializationNotFoundError,
        );
        expect(mockCharactersRepo.addAbility).not.toHaveBeenCalled();
    });

    it.each([
        ['a basic ability', ability(1, 'Atletica', null).specialization],
        [
            'the generic row of a grouped ability',
            ability(2, 'Lingua', null, { basic: false, group: true })
                .specialization,
        ],
    ])('throws for %s', async (_case, specialization) => {
        mockAbilitiesRepo.findSpecialization.mockResolvedValue(specialization);

        await expect(
            service.addAbility('userId', specialization.id),
        ).rejects.toThrow(AbilityNotAddableError);
        expect(mockCharactersRepo.addAbility).not.toHaveBeenCalled();
    });

    it('throws when the character already owns it', async () => {
        mockAbilitiesRepo.findSpecialization.mockResolvedValue(
            ability(3, 'Mischia', 'Scherma').specialization,
        );
        mockCharactersRepo.findAbilitySpecializationIds.mockResolvedValue([3]);

        await expect(service.addAbility('userId', 3)).rejects.toThrow(
            AbilityAlreadyOwnedError,
        );
        expect(mockCharactersRepo.addAbility).not.toHaveBeenCalled();
    });
});

describe('updateCharacteristic', () => {
    beforeEach(() => {
        mockCharactersRepo.findActiveId.mockResolvedValue(10);
        mockCharactersRepo.findCharacteristic.mockResolvedValue({
            value: 30,
            advancement: 5,
        });
    });

    it('updates the characteristic of the active character', async () => {
        await service.updateCharacteristic('userId', 3, { advancement: 10 });

        expect(mockCharactersRepo.findCharacteristic).toHaveBeenCalledWith(
            10,
            3,
        );
        expect(mockCharactersRepo.updateCharacteristic).toHaveBeenCalledWith(
            10,
            3,
            { advancement: 10 },
        );
    });

    it('adds what the max wounds gain to the current wounds', async () => {
        mockCharactersRepo.findPools
            .mockResolvedValueOnce(poolsRow({ healthCurrent: 5 }))
            .mockResolvedValueOnce(poolsRow({ toughness: 30 }));

        await service.updateCharacteristic('userId', 4, { value: 30 });

        // max 8 -> 10
        expect(mockCharactersRepo.updateStats).toHaveBeenCalledWith(10, {
            healthCurrent: 7,
        });
    });

    it('caps the current wounds when the max wounds drop below them', async () => {
        mockCharactersRepo.findPools
            .mockResolvedValueOnce(poolsRow({ healthCurrent: 7 }))
            .mockResolvedValueOnce(poolsRow({ toughness: 10 }));

        await service.updateCharacteristic('userId', 4, { value: 10 });

        // max 8 -> 6
        expect(mockCharactersRepo.updateStats).toHaveBeenCalledWith(10, {
            healthCurrent: 6,
        });
    });

    it('keeps the current wounds when the max wounds drop above them', async () => {
        mockCharactersRepo.findPools
            .mockResolvedValueOnce(poolsRow({ healthCurrent: 3 }))
            .mockResolvedValueOnce(poolsRow({ toughness: 10 }));

        await service.updateCharacteristic('userId', 4, { value: 10 });

        expect(mockCharactersRepo.updateStats).toHaveBeenCalledWith(10, {
            healthCurrent: 3,
        });
    });

    it('leaves the current wounds alone when the max wounds do not move', async () => {
        await service.updateCharacteristic('userId', 3, { advancement: 1 });

        expect(mockCharactersRepo.transaction).toHaveBeenCalled();
        expect(mockCharactersRepo.updateStats).not.toHaveBeenCalled();
    });

    it('has no upper limit', async () => {
        await service.updateCharacteristic('userId', 3, {
            value: 90,
            advancement: 60,
        });

        expect(mockCharactersRepo.updateCharacteristic).toHaveBeenCalledWith(
            10,
            3,
            { value: 90, advancement: 60 },
        );
    });

    it('throws when the character has no such characteristic', async () => {
        mockCharactersRepo.findCharacteristic.mockResolvedValue(undefined);

        await expect(
            service.updateCharacteristic('userId', 3, { value: 30 }),
        ).rejects.toThrow(CharacteristicNotFoundError);
        expect(mockCharactersRepo.updateCharacteristic).not.toHaveBeenCalled();
    });

    it('throws when the user has no active character', async () => {
        mockCharactersRepo.findActiveId.mockResolvedValue(undefined);

        await expect(
            service.updateCharacteristic('userId', 3, { value: 30 }),
        ).rejects.toThrow(ActiveCharacterNotFoundError);
    });
});

describe('updateStats', () => {
    it('updates the stats of the active character', async () => {
        mockCharactersRepo.findActiveId.mockResolvedValue(10);

        await service.updateStats('userId', { healthCurrent: 5 });

        expect(mockCharactersRepo.findActiveId).toHaveBeenCalledWith(1);
        expect(mockCharactersRepo.updateStats).toHaveBeenCalledWith(10, {
            healthCurrent: 5,
        });
    });

    it.each([
        ['wounds', { healthCurrent: 20 }, { healthCurrent: 8 }],
        ['fortune', { fortuneCurrent: 5 }, { fortuneCurrent: 2 }],
        ['resolve', { resolveCurrent: 5 }, { resolveCurrent: 1 }],
    ])('caps the current %s set to the max', async (_pool, set, capped) => {
        mockCharactersRepo.findActiveId.mockResolvedValue(10);
        mockCharactersRepo.findPools
            .mockResolvedValueOnce(poolsRow())
            .mockResolvedValueOnce(poolsRow(set));

        await service.updateStats('userId', set);

        expect(mockCharactersRepo.findPools).toHaveBeenCalledWith(10);
        expect(mockCharactersRepo.updateStats).toHaveBeenNthCalledWith(
            1,
            10,
            set,
        );
        expect(mockCharactersRepo.updateStats).toHaveBeenNthCalledWith(
            2,
            10,
            capped,
        );
    });

    it('adds what the fate gains to the current fortune', async () => {
        mockCharactersRepo.findActiveId.mockResolvedValue(10);
        mockCharactersRepo.findPools
            .mockResolvedValueOnce(poolsRow({ fortuneCurrent: 1 }))
            .mockResolvedValueOnce(poolsRow({ fate: 3, fortuneCurrent: 1 }));

        await service.updateStats('userId', { fate: 3 });

        // max fortune 2 -> 3
        expect(mockCharactersRepo.updateStats).toHaveBeenLastCalledWith(10, {
            fortuneCurrent: 2,
        });
    });

    it('caps the current resolve when the resilience drops below it', async () => {
        mockCharactersRepo.findActiveId.mockResolvedValue(10);
        mockCharactersRepo.findPools
            .mockResolvedValueOnce(
                poolsRow({ resilience: 3, resolveCurrent: 3 }),
            )
            .mockResolvedValueOnce(
                poolsRow({ resilience: 1, resolveCurrent: 3 }),
            );

        await service.updateStats('userId', { resilience: 1 });

        expect(mockCharactersRepo.updateStats).toHaveBeenLastCalledWith(10, {
            resolveCurrent: 1,
        });
    });

    it('caps a current value set with its max lowered in the same change', async () => {
        mockCharactersRepo.findActiveId.mockResolvedValue(10);
        mockCharactersRepo.findPools
            .mockResolvedValueOnce(poolsRow({ fate: 3, fortuneCurrent: 3 }))
            .mockResolvedValueOnce(poolsRow({ fate: 1, fortuneCurrent: 3 }));

        await service.updateStats('userId', { fate: 1, fortuneCurrent: 3 });

        expect(mockCharactersRepo.updateStats).toHaveBeenLastCalledWith(10, {
            fortuneCurrent: 1,
        });
    });

    it('writes nothing more when the pools stay in their max', async () => {
        mockCharactersRepo.findActiveId.mockResolvedValue(10);

        await service.updateStats('userId', { moneyGold: 3 });

        expect(mockCharactersRepo.updateStats).toHaveBeenCalledTimes(1);
    });

    it('throws when the user has no active character', async () => {
        mockCharactersRepo.findActiveId.mockResolvedValue(undefined);

        await expect(
            service.updateStats('userId', { healthCurrent: 5 }),
        ).rejects.toThrow(ActiveCharacterNotFoundError);
        expect(mockCharactersRepo.updateStats).not.toHaveBeenCalled();
    });
});

describe('removeAbility', () => {
    beforeEach(() => {
        mockCharactersRepo.findActiveId.mockResolvedValue(10);
        mockCharactersRepo.findAbilitySpecializationIds.mockResolvedValue([3]);
        mockAbilitiesRepo.findSpecialization.mockResolvedValue(
            ability(3, 'Mischia', 'Scherma').specialization,
        );
    });

    it('removes the ability from the active character', async () => {
        await service.removeAbility('userId', 3);

        expect(mockCharactersRepo.removeAbility).toHaveBeenCalledWith(10, 3);
    });

    it('throws when the user has no active character', async () => {
        mockCharactersRepo.findActiveId.mockResolvedValue(undefined);

        await expect(service.removeAbility('userId', 3)).rejects.toThrow(
            ActiveCharacterNotFoundError,
        );
        expect(mockCharactersRepo.removeAbility).not.toHaveBeenCalled();
    });

    it('throws when the specialization does not exist', async () => {
        mockAbilitiesRepo.findSpecialization.mockResolvedValue(undefined);

        await expect(service.removeAbility('userId', 3)).rejects.toThrow(
            AbilitySpecializationNotFoundError,
        );
        expect(mockCharactersRepo.removeAbility).not.toHaveBeenCalled();
    });

    it('throws for the generic row of a basic ability, even if owned', async () => {
        mockAbilitiesRepo.findSpecialization.mockResolvedValue(
            ability(1, 'Atletica', null).specialization,
        );
        mockCharactersRepo.findAbilitySpecializationIds.mockResolvedValue([1]);

        await expect(service.removeAbility('userId', 1)).rejects.toThrow(
            AbilityNotRemovableError,
        );
        expect(mockCharactersRepo.removeAbility).not.toHaveBeenCalled();
    });

    it('throws when the character does not own it', async () => {
        mockCharactersRepo.findAbilitySpecializationIds.mockResolvedValue([]);

        await expect(service.removeAbility('userId', 3)).rejects.toThrow(
            AbilityNotOwnedError,
        );
        expect(mockCharactersRepo.removeAbility).not.toHaveBeenCalled();
    });
});

describe('updateAbilityAdvancement', () => {
    beforeEach(() => {
        mockCharactersRepo.findActiveId.mockResolvedValue(10);
        mockCharactersRepo.findAbilitySpecializationIds.mockResolvedValue([]);
    });

    it('sets the advances of an owned ability', async () => {
        mockAbilitiesRepo.findSpecialization.mockResolvedValue(
            ability(3, 'Mischia', 'Scherma').specialization,
        );
        mockCharactersRepo.findAbilitySpecializationIds.mockResolvedValue([3]);

        await service.updateAbilityAdvancement('userId', 3, 10);

        expect(mockCharactersRepo.setAbilityAdvancement).toHaveBeenCalledWith(
            10,
            3,
            10,
        );
    });

    it('sets the advances of a basic ability not owned yet', async () => {
        mockAbilitiesRepo.findSpecialization.mockResolvedValue(
            ability(1, 'Atletica', null).specialization,
        );

        await service.updateAbilityAdvancement('userId', 1, 5);

        expect(mockCharactersRepo.setAbilityAdvancement).toHaveBeenCalledWith(
            10,
            1,
            5,
        );
    });

    it('throws for the generic row of a grouped ability', async () => {
        mockAbilitiesRepo.findSpecialization.mockResolvedValue(
            ability(4, 'Arte', null, { group: true }).specialization,
        );

        await expect(
            service.updateAbilityAdvancement('userId', 4, 1),
        ).rejects.toThrow(AbilityGroupGenericError);
        expect(mockCharactersRepo.setAbilityAdvancement).not.toHaveBeenCalled();
    });

    it('throws for an addable ability the character does not own', async () => {
        mockAbilitiesRepo.findSpecialization.mockResolvedValue(
            ability(3, 'Mischia', 'Scherma').specialization,
        );

        await expect(
            service.updateAbilityAdvancement('userId', 3, 10),
        ).rejects.toThrow(AbilityNotOwnedError);
        expect(mockCharactersRepo.setAbilityAdvancement).not.toHaveBeenCalled();
    });

    it('throws when the specialization does not exist', async () => {
        mockAbilitiesRepo.findSpecialization.mockResolvedValue(undefined);

        await expect(
            service.updateAbilityAdvancement('userId', 3, 10),
        ).rejects.toThrow(AbilitySpecializationNotFoundError);
        expect(mockCharactersRepo.setAbilityAdvancement).not.toHaveBeenCalled();
    });

    it('throws when the user has no active character', async () => {
        mockCharactersRepo.findActiveId.mockResolvedValue(undefined);

        await expect(
            service.updateAbilityAdvancement('userId', 3, 10),
        ).rejects.toThrow(ActiveCharacterNotFoundError);
    });
});

describe('findAvailableTalents', () => {
    beforeEach(() => {
        mockCharactersRepo.findActiveId.mockResolvedValue(10);
        mockCharactersRepo.findTalentSpecializationIds.mockResolvedValue([]);
    });

    it('lists talents and named specializations, without the owned ones', async () => {
        mockCharactersRepo.findTalentSpecializationIds.mockResolvedValue([4]);
        mockTalentsRepo.findAllSpecializations.mockResolvedValue([
            talent(1, 'Fortunato', null).specialization,
            // grouped, generic: a placeholder
            talent(2, 'Etichetta (Gruppo)', null, { group: true })
                .specialization,
            talent(3, 'Etichetta (Gruppo)', 'Nobiltà').specialization,
            // owned
            talent(4, 'Etichetta (Gruppo)', 'Soldati').specialization,
        ]);

        const available = await service.findAvailableTalents('userId');

        expect(
            mockCharactersRepo.findTalentSpecializationIds,
        ).toHaveBeenCalledWith(10);
        expect(available).toEqual([
            {
                id: 3,
                talentId: 3,
                name: 'Etichetta (Gruppo)',
                specialization: 'Nobiltà',
                group: true,
                tests: null,
                max: { type: 'unlimited', value: null, characteristic: null },
                automatic: null,
            },
            {
                id: 1,
                talentId: 1,
                name: 'Fortunato',
                specialization: null,
                group: false,
                tests: null,
                max: { type: 'unlimited', value: null, characteristic: null },
                automatic: '+1 alla Fortuna massima per grado: già incluso',
            },
        ]);
    });

    it('throws when the user has no active character', async () => {
        mockCharactersRepo.findActiveId.mockResolvedValue(undefined);

        await expect(service.findAvailableTalents('userId')).rejects.toThrow(
            ActiveCharacterNotFoundError,
        );
    });
});

describe('addTalent', () => {
    beforeEach(() => {
        mockCharactersRepo.findActiveId.mockResolvedValue(10);
        mockCharactersRepo.findTalentSpecializationIds.mockResolvedValue([]);
    });

    it.each([
        ['a talent', talent(1, 'Fortunato', null).specialization],
        [
            'a specialization of a grouped talent',
            talent(3, 'Etichetta (Gruppo)', 'Nobiltà').specialization,
        ],
    ])('adds %s to the active character', async (_case, specialization) => {
        mockTalentsRepo.findSpecialization.mockResolvedValue(specialization);

        await service.addTalent('userId', specialization.id);

        expect(mockTalentsRepo.findSpecialization).toHaveBeenCalledWith(
            specialization.id,
        );
        expect(mockCharactersRepo.addTalent).toHaveBeenCalledWith(
            10,
            specialization.id,
        );
    });

    it('adds the toughness bonus of Gagliardo to the current wounds', async () => {
        mockTalentsRepo.findSpecialization.mockResolvedValue(
            talent(5, 'Gagliardo', null).specialization,
        );
        mockCharactersRepo.findPools
            .mockResolvedValueOnce(poolsRow({ healthCurrent: 4 }))
            .mockResolvedValueOnce(
                poolsRow({}, [{ name: 'Gagliardo', advancement: 1 }]),
            );

        await service.addTalent('userId', 5);

        expect(mockCharactersRepo.updateStats).toHaveBeenCalledWith(10, {
            healthCurrent: 6,
        });
    });

    it.each([
        ['Fortunato', 'fortune', { fortuneCurrent: 1 }, { fortuneCurrent: 2 }],
        ['Risoluto', 'resolve', { resolveCurrent: 0 }, { resolveCurrent: 1 }],
    ])(
        'adds an advance of %s to the current %s',
        async (name, _pool, before, expected) => {
            mockTalentsRepo.findSpecialization.mockResolvedValue(
                talent(6, name, null).specialization,
            );
            mockCharactersRepo.findPools
                .mockResolvedValueOnce(poolsRow(before))
                .mockResolvedValueOnce(
                    poolsRow(before, [{ name, advancement: 1 }]),
                );

            await service.addTalent('userId', 6);

            expect(mockCharactersRepo.updateStats).toHaveBeenCalledWith(
                10,
                expected,
            );
        },
    );

    it('throws for the generic row of a grouped talent', async () => {
        mockTalentsRepo.findSpecialization.mockResolvedValue(
            talent(2, 'Etichetta (Gruppo)', null, { group: true })
                .specialization,
        );

        await expect(service.addTalent('userId', 2)).rejects.toThrow(
            TalentNotAddableError,
        );
        expect(mockCharactersRepo.addTalent).not.toHaveBeenCalled();
    });

    it('throws when the specialization does not exist', async () => {
        mockTalentsRepo.findSpecialization.mockResolvedValue(undefined);

        await expect(service.addTalent('userId', 3)).rejects.toThrow(
            TalentSpecializationNotFoundError,
        );
        expect(mockCharactersRepo.addTalent).not.toHaveBeenCalled();
    });

    it('throws when the character already owns it', async () => {
        mockTalentsRepo.findSpecialization.mockResolvedValue(
            talent(1, 'Fortunato', null).specialization,
        );
        mockCharactersRepo.findTalentSpecializationIds.mockResolvedValue([1]);

        await expect(service.addTalent('userId', 1)).rejects.toThrow(
            TalentAlreadyOwnedError,
        );
        expect(mockCharactersRepo.addTalent).not.toHaveBeenCalled();
    });

    it('throws when the user has no active character', async () => {
        mockCharactersRepo.findActiveId.mockResolvedValue(undefined);

        await expect(service.addTalent('userId', 1)).rejects.toThrow(
            ActiveCharacterNotFoundError,
        );
        expect(mockCharactersRepo.addTalent).not.toHaveBeenCalled();
    });
});

describe('updateTalentAdvancement', () => {
    beforeEach(() => {
        mockCharactersRepo.findActiveId.mockResolvedValue(10);
        mockCharactersRepo.findTalentSpecializationIds.mockResolvedValue([1]);
    });

    it('sets how many times an owned talent is taken, even beyond its max', async () => {
        await service.updateTalentAdvancement('userId', 1, 99);

        expect(mockCharactersRepo.setTalentAdvancement).toHaveBeenCalledWith(
            10,
            1,
            99,
        );
    });

    it('moves the current wounds with the advances of Gagliardo', async () => {
        mockCharactersRepo.findPools
            .mockResolvedValueOnce(
                poolsRow({ healthCurrent: 10 }, [
                    { name: 'Gagliardo', advancement: 1 },
                ]),
            )
            .mockResolvedValueOnce(
                poolsRow({}, [{ name: 'Gagliardo', advancement: 3 }]),
            );

        await service.updateTalentAdvancement('userId', 1, 3);

        // max 10 -> 14
        expect(mockCharactersRepo.updateStats).toHaveBeenCalledWith(10, {
            healthCurrent: 14,
        });
    });

    it('throws when the character does not own it', async () => {
        await expect(
            service.updateTalentAdvancement('userId', 2, 2),
        ).rejects.toThrow(TalentNotOwnedError);
        expect(mockCharactersRepo.setTalentAdvancement).not.toHaveBeenCalled();
    });

    it('throws when the user has no active character', async () => {
        mockCharactersRepo.findActiveId.mockResolvedValue(undefined);

        await expect(
            service.updateTalentAdvancement('userId', 1, 2),
        ).rejects.toThrow(ActiveCharacterNotFoundError);
    });
});

describe('removeTalent', () => {
    beforeEach(() => {
        mockCharactersRepo.findActiveId.mockResolvedValue(10);
        mockCharactersRepo.findTalentSpecializationIds.mockResolvedValue([1]);
    });

    it('removes an owned talent', async () => {
        await service.removeTalent('userId', 1);

        expect(mockCharactersRepo.removeTalent).toHaveBeenCalledWith(10, 1);
    });

    it('caps the current wounds when Gagliardo is removed', async () => {
        mockCharactersRepo.findPools
            .mockResolvedValueOnce(
                poolsRow({ healthCurrent: 10 }, [
                    { name: 'Gagliardo', advancement: 1 },
                ]),
            )
            .mockResolvedValueOnce(poolsRow({ healthCurrent: 10 }));

        await service.removeTalent('userId', 1);

        expect(mockCharactersRepo.updateStats).toHaveBeenCalledWith(10, {
            healthCurrent: 8,
        });
    });

    it('throws when the character does not own it', async () => {
        await expect(service.removeTalent('userId', 2)).rejects.toThrow(
            TalentNotOwnedError,
        );
        expect(mockCharactersRepo.removeTalent).not.toHaveBeenCalled();
    });

    it('throws when the user has no active character', async () => {
        mockCharactersRepo.findActiveId.mockResolvedValue(undefined);

        await expect(service.removeTalent('userId', 1)).rejects.toThrow(
            ActiveCharacterNotFoundError,
        );
    });
});

describe('setCareer', () => {
    const status = { tierId: 3, standing: 2 };

    beforeEach(() => {
        mockCharactersRepo.findActiveId.mockResolvedValue(10);
        mockCareersRepo.findStatus.mockResolvedValue(status);
        mockCharactersRepo.findCareers.mockResolvedValue([
            { id: 1, careerId: 12, level: 2, order: 1 },
            { id: 2, careerId: 13, level: 1, order: 2 },
        ]);
    });

    it('advances in the current career, which stays on top', async () => {
        await service.setCareer('userId', { careerId: 13, level: 2 });

        expect(mockCareersRepo.findStatus).toHaveBeenCalledWith(13, 2);
        expect(mockCharactersRepo.updateCareer).toHaveBeenCalledWith(2, {
            level: 2,
            order: 2,
        });
        expect(mockCharactersRepo.addCareer).not.toHaveBeenCalled();
        expect(mockCharactersRepo.updateStatus).toHaveBeenCalledWith(
            10,
            status,
        );
    });

    it('adds a new career on top, at the chosen level', async () => {
        await service.setCareer('userId', { careerId: 14, level: 3 });

        expect(mockCharactersRepo.addCareer).toHaveBeenCalledWith({
            characterId: 10,
            careerId: 14,
            level: 3,
            order: 3,
        });
        expect(mockCharactersRepo.updateCareer).not.toHaveBeenCalled();
        expect(mockCharactersRepo.updateStatus).toHaveBeenCalledWith(
            10,
            status,
        );
    });

    it('resumes a career taken before, moving it on top', async () => {
        await service.setCareer('userId', { careerId: 12, level: 1 });

        expect(mockCharactersRepo.updateCareer).toHaveBeenCalledWith(1, {
            level: 1,
            order: 3,
        });
        expect(mockCharactersRepo.addCareer).not.toHaveBeenCalled();
    });

    it('throws when the career has no such level', async () => {
        mockCareersRepo.findStatus.mockResolvedValue(undefined);

        await expect(
            service.setCareer('userId', { careerId: 12, level: 5 }),
        ).rejects.toThrow(CareerLevelNotFoundError);
        expect(mockCharactersRepo.transaction).not.toHaveBeenCalled();
    });

    it('throws when the user has no active character', async () => {
        mockCharactersRepo.findActiveId.mockResolvedValue(undefined);

        await expect(
            service.setCareer('userId', { careerId: 12, level: 1 }),
        ).rejects.toThrow(ActiveCharacterNotFoundError);
        expect(mockCharactersRepo.transaction).not.toHaveBeenCalled();
    });
});

describe('removeCareer', () => {
    const status = { tierId: 3, standing: 2 };

    beforeEach(() => {
        mockCharactersRepo.findActiveId.mockResolvedValue(10);
        mockCareersRepo.findStatus.mockResolvedValue(status);
        mockCharactersRepo.findCareers.mockResolvedValue([
            { id: 1, careerId: 12, level: 2, order: 1 },
            { id: 2, careerId: 14, level: 3, order: 2 },
            { id: 3, careerId: 13, level: 1, order: 3 },
        ]);
    });

    it('removes a previous career, the current one stays', async () => {
        await service.removeCareer('userId', 14);

        expect(mockCharactersRepo.removeCareer).toHaveBeenCalledWith(2);
        expect(mockCharactersRepo.updateStatus).not.toHaveBeenCalled();
    });

    it('removes the current career, back to the previous one and its status', async () => {
        await service.removeCareer('userId', 13);

        expect(mockCharactersRepo.removeCareer).toHaveBeenCalledWith(3);
        expect(mockCareersRepo.findStatus).toHaveBeenCalledWith(14, 3);
        expect(mockCharactersRepo.updateStatus).toHaveBeenCalledWith(
            10,
            status,
        );
    });

    it('throws when it is the only career', async () => {
        mockCharactersRepo.findCareers.mockResolvedValue([
            { id: 1, careerId: 12, level: 2, order: 1 },
        ]);

        await expect(service.removeCareer('userId', 12)).rejects.toThrow(
            OnlyCareerNotRemovableError,
        );
        expect(mockCharactersRepo.removeCareer).not.toHaveBeenCalled();
    });

    it('throws when the character never took the career', async () => {
        await expect(service.removeCareer('userId', 99)).rejects.toThrow(
            CareerNotTakenError,
        );
        expect(mockCharactersRepo.removeCareer).not.toHaveBeenCalled();
    });

    it('throws when the user has no active character', async () => {
        mockCharactersRepo.findActiveId.mockResolvedValue(undefined);

        await expect(service.removeCareer('userId', 14)).rejects.toThrow(
            ActiveCharacterNotFoundError,
        );
        expect(mockCharactersRepo.transaction).not.toHaveBeenCalled();
    });
});

describe('deleteCharacter', () => {
    it('deactivates the active character', async () => {
        mockCharactersRepo.findActiveId.mockResolvedValue(10);

        await service.deleteCharacter('userId');

        expect(mockCharactersRepo.deactivate).toHaveBeenCalledWith(10);
    });

    it('throws when the user has no active character', async () => {
        mockCharactersRepo.findActiveId.mockResolvedValue(undefined);

        await expect(service.deleteCharacter('userId')).rejects.toThrow(
            ActiveCharacterNotFoundError,
        );
        expect(mockCharactersRepo.deactivate).not.toHaveBeenCalled();
    });

    it('throws when the user does not exist', async () => {
        mockUsersRepo.findByUserId.mockResolvedValueOnce(undefined);

        await expect(service.deleteCharacter('userId')).rejects.toThrow(
            UserNotFoundError,
        );
        expect(mockCharactersRepo.findActiveId).not.toHaveBeenCalled();
    });
});

describe('items', () => {
    beforeEach(() => {
        mockCharactersRepo.findActiveId.mockResolvedValue(10);
        mockCharactersRepo.findItems.mockResolvedValue([
            { id: 1, name: 'Zaino' },
            { id: 2, name: 'Corda' },
        ]);
    });

    describe('addItem', () => {
        it('adds a trimmed item, quantity 1 and no price by default', async () => {
            mockCharactersRepo.addItem.mockResolvedValue(3);

            const result = await service.addItem('userId', {
                name: ' Lanterna ',
            });

            expect(result).toEqual({ id: 3 });
            expect(mockCharactersRepo.addItem).toHaveBeenCalledWith(10, {
                name: 'Lanterna',
                quantity: 1,
                priceGold: null,
                priceSilver: null,
                priceCopper: null,
            });
        });

        it('keeps the given quantity and price', async () => {
            mockCharactersRepo.addItem.mockResolvedValue(3);

            await service.addItem('userId', {
                name: 'Lanterna',
                quantity: 2,
                priceSilver: 5,
                priceCopper: 6,
            });

            expect(mockCharactersRepo.addItem).toHaveBeenCalledWith(10, {
                name: 'Lanterna',
                quantity: 2,
                priceGold: null,
                priceSilver: 5,
                priceCopper: 6,
            });
        });

        it('rejects a name already taken, ignoring case', async () => {
            await expect(
                service.addItem('userId', { name: 'zaino' }),
            ).rejects.toThrow(ItemNameTakenError);
            expect(mockCharactersRepo.addItem).not.toHaveBeenCalled();
        });

        it('throws when the user has no active character', async () => {
            mockCharactersRepo.findActiveId.mockResolvedValue(undefined);

            await expect(
                service.addItem('userId', { name: 'Lanterna' }),
            ).rejects.toThrow(ActiveCharacterNotFoundError);
        });
    });

    describe('updateItem', () => {
        it('updates the item, trimming the name', async () => {
            await service.updateItem('userId', 1, {
                name: ' Zaino grande ',
                priceGold: null,
            });

            expect(mockCharactersRepo.updateItem).toHaveBeenCalledWith(10, 1, {
                name: 'Zaino grande',
                priceGold: null,
            });
        });

        it('allows keeping its own name with another case', async () => {
            await service.updateItem('userId', 1, { name: 'ZAINO' });

            expect(mockCharactersRepo.updateItem).toHaveBeenCalledWith(10, 1, {
                name: 'ZAINO',
            });
        });

        it('rejects the name of another item', async () => {
            await expect(
                service.updateItem('userId', 1, { name: 'corda' }),
            ).rejects.toThrow(ItemNameTakenError);
            expect(mockCharactersRepo.updateItem).not.toHaveBeenCalled();
        });

        it('rejects an item of another character', async () => {
            await expect(
                service.updateItem('userId', 99, { quantity: 2 }),
            ).rejects.toThrow(ItemNotFoundError);
        });

        it('updates without a name, skipping the name check', async () => {
            await service.updateItem('userId', 2, { quantity: 4 });

            expect(mockCharactersRepo.updateItem).toHaveBeenCalledWith(10, 2, {
                quantity: 4,
            });
        });

        it('rejects an empty update', async () => {
            await expect(service.updateItem('userId', 1, {})).rejects.toThrow(
                NothingToUpdateError,
            );
        });
    });

    describe('removeItem', () => {
        it('removes an owned item', async () => {
            await service.removeItem('userId', 2);

            expect(mockCharactersRepo.removeItem).toHaveBeenCalledWith(10, 2);
        });

        it('rejects an item of another character', async () => {
            await expect(service.removeItem('userId', 99)).rejects.toThrow(
                ItemNotFoundError,
            );
            expect(mockCharactersRepo.removeItem).not.toHaveBeenCalled();
        });
    });
});

describe('empty updates', () => {
    it('updateStats throws with no stat to update', async () => {
        await expect(service.updateStats('userId', {})).rejects.toThrow(
            NothingToUpdateError,
        );
        expect(mockCharactersRepo.updateStats).not.toHaveBeenCalled();
    });

    it('updateCharacteristic throws with no field to update', async () => {
        await expect(
            service.updateCharacteristic('userId', 3, {}),
        ).rejects.toThrow(NothingToUpdateError);
        expect(mockCharactersRepo.updateCharacteristic).not.toHaveBeenCalled();
    });
});
