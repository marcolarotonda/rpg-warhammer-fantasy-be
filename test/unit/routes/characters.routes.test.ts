import {
    CareerLevelNotFoundError,
    CareerNotTakenError,
    OnlyCareerNotRemovableError,
} from '@/errors/careers.errors.js';
import {
    AbilityAlreadyOwnedError,
    AbilityNotAddableError,
    AbilityNotOwnedError,
    AbilityNotRemovableError,
    AbilitySpecializationNotFoundError,
    ActiveCharacterExistsError,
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
import { RaceNotFoundError } from '@/errors/races.errors.js';
import { CHARACTER_STAT_FIELDS } from '@/repository/characters.repo.js';
import charactersRoutes from '@/routes/characters.routes.js';
import type {
    AvailableAbility,
    AvailableTalent,
    CharacterSheet,
    CreateCharacterInput,
} from '@/service/characters.service.js';
import type { FastifyInstance } from 'fastify';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { initApp } from '../utils/unit.test.utils.js';

let app: FastifyInstance;

const mockCharactersService = {
    findActiveByUserId: vi.fn(),
    createCharacter: vi.fn(),
    findAvailableAbilities: vi.fn(),
    addAbility: vi.fn(),
    updateCharacteristic: vi.fn(),
    updateStats: vi.fn(),
    removeAbility: vi.fn(),
    updateAbilityAdvancement: vi.fn(),
    findAvailableTalents: vi.fn(),
    addTalent: vi.fn(),
    updateTalentAdvancement: vi.fn(),
    removeTalent: vi.fn(),
    deleteCharacter: vi.fn(),
    addItem: vi.fn(),
    updateItem: vi.fn(),
    removeItem: vi.fn(),
    setCareer: vi.fn(),
    removeCareer: vi.fn(),
};

const body: CreateCharacterInput = {
    name: 'Hans',
    raceId: 1,
    careerId: 2,
};

beforeAll(async () => {
    app = initApp(
        { charactersService: mockCharactersService },
        charactersRoutes,
    );
    await app.ready();
});

beforeEach(() => {
    vi.clearAllMocks();
});

function post(payload: unknown) {
    return app.inject({
        method: 'POST',
        url: '/characters',
        payload: payload as object,
    });
}

describe('POST /characters', () => {
    it('201', async () => {
        mockCharactersService.createCharacter.mockResolvedValue(undefined);

        const response = await post(body);

        expect(response.statusCode).toBe(201);
        expect(response.json()).toEqual({ message: 'created' });
        expect(mockCharactersService.createCharacter).toHaveBeenCalledWith(
            'userId',
            body,
        );
    });

    it.each([
        ['an invalid race id', { raceId: 0 }],
        ['an empty name', { name: '' }],
        ['a missing career', { careerId: undefined }],
    ])('400 with %s', async (_case, change) => {
        const response = await post({ ...body, ...change });

        expect(response.statusCode).toBe(400);
        expect(mockCharactersService.createCharacter).not.toHaveBeenCalled();
    });

    it.each([
        [400, new InvalidCharacterCreationError('reason')],
        [404, new RaceNotFoundError(1)],
        [409, new ActiveCharacterExistsError('userId')],
        [500, new Error()],
    ])('%i when the service throws', async (status, error) => {
        mockCharactersService.createCharacter.mockRejectedValue(error);

        const response = await post(body);

        expect(response.statusCode).toBe(status);
    });
});

const sheet: CharacterSheet = {
    id: 10,
    name: 'Hans',
    race: { id: 1, name: 'Umano', woundsUseStrength: true },
    career: {
        id: 2,
        name: 'Soldato',
        class: { id: 7, name: 'Guerrieri' },
        level: 1,
        levelName: 'Recluta',
    },
    careerHistory: [],
    sin: 0,
    faith: null,
    magic: null,
    tier: { id: 2, name: 'Argento' },
    standing: 1,
    characteristics: [
        {
            id: 1,
            name: 'Abilità di Combattimento',
            value: 20,
            talentBonus: 0,
            talentBonusSource: null,
            advancement: 0,
        },
    ],
    abilities: [
        {
            id: 5,
            abilityId: 3,
            name: 'Mischia',
            specialization: 'Base',
            basic: true,
            group: true,
            characteristic: { id: 1, name: 'Abilità di Combattimento' },
            advancement: 5,
            value: 25,
        },
    ],
    talents: [
        {
            id: 40,
            talentId: 20,
            name: 'Robusto',
            specialization: null,
            group: false,
            description: 'description',
            tests: null,
            advancement: 1,
            max: {
                type: 'characteristic_bonus',
                value: null,
                characteristic: { id: 4, name: 'Resistenza' },
            },
            automatic: null,
        },
    ],
    movement: 4,
    healthCurrent: 8,
    healthMax: 8,
    fate: 2,
    fortuneCurrent: 2,
    fortuneMax: 2,
    resilience: 1,
    resolveCurrent: 1,
    resolveMax: 1,
    extraPoints: 3,
    expActual: 0,
    expSpent: 0,
    moneyGold: 0,
    moneySilver: 0,
    moneyCopper: 0,
    items: [
        {
            id: 4,
            name: 'Zaino',
            quantity: 1,
            priceGold: null,
            priceSilver: 4,
            priceCopper: 10,
        },
    ],
    weapons: [],
    armour: [],
};

describe('GET /characters', () => {
    it('200', async () => {
        mockCharactersService.findActiveByUserId.mockResolvedValue(sheet);

        const response = await app.inject({
            method: 'GET',
            url: '/characters',
        });

        expect(response.statusCode).toBe(200);
        expect(response.json()).toEqual(sheet);
        expect(mockCharactersService.findActiveByUserId).toHaveBeenCalledWith(
            'userId',
        );
    });

    it.each([
        [404, new ActiveCharacterNotFoundError('userId')],
        [500, new Error()],
    ])('%i when the service throws', async (status, error) => {
        mockCharactersService.findActiveByUserId.mockRejectedValue(error);

        const response = await app.inject({
            method: 'GET',
            url: '/characters',
        });

        expect(response.statusCode).toBe(status);
    });
});

describe('GET /characters/abilities/available', () => {
    const available: AvailableAbility[] = [
        {
            id: 7,
            abilityId: 4,
            name: 'Mischia',
            specialization: 'Scherma',
            basic: true,
            group: true,
            characteristic: { id: 1, name: 'Abilità di Combattimento' },
        },
    ];

    function get() {
        return app.inject({
            method: 'GET',
            url: '/characters/abilities/available',
        });
    }

    it('200', async () => {
        mockCharactersService.findAvailableAbilities.mockResolvedValue(
            available,
        );

        const response = await get();

        expect(response.statusCode).toBe(200);
        expect(response.json()).toEqual(available);
        expect(
            mockCharactersService.findAvailableAbilities,
        ).toHaveBeenCalledWith('userId');
    });

    it.each([
        [404, new ActiveCharacterNotFoundError('userId')],
        [500, new Error()],
    ])('%i when the service throws', async (status, error) => {
        mockCharactersService.findAvailableAbilities.mockRejectedValue(error);

        const response = await get();

        expect(response.statusCode).toBe(status);
    });
});

describe('POST /characters/abilities', () => {
    function postAbility(payload: unknown) {
        return app.inject({
            method: 'POST',
            url: '/characters/abilities',
            payload: payload as object,
        });
    }

    it('201', async () => {
        mockCharactersService.addAbility.mockResolvedValue(undefined);

        const response = await postAbility({ specializationId: 7 });

        expect(response.statusCode).toBe(201);
        expect(response.json()).toEqual({ message: 'created' });
        expect(mockCharactersService.addAbility).toHaveBeenCalledWith(
            'userId',
            7,
        );
    });

    it.each([
        ['an invalid id', { specializationId: 0 }],
        ['a missing id', {}],
    ])('400 with %s', async (_case, payload) => {
        const response = await postAbility(payload);

        expect(response.statusCode).toBe(400);
        expect(mockCharactersService.addAbility).not.toHaveBeenCalled();
    });

    it.each([
        [400, new AbilityNotAddableError(7)],
        [404, new AbilitySpecializationNotFoundError(7)],
        [404, new ActiveCharacterNotFoundError('userId')],
        [409, new AbilityAlreadyOwnedError(7)],
        [500, new Error()],
    ])('%i when the service throws', async (status, error) => {
        mockCharactersService.addAbility.mockRejectedValue(error);

        const response = await postAbility({ specializationId: 7 });

        expect(response.statusCode).toBe(status);
    });
});

describe('PATCH /characters/characteristics/:characteristicId', () => {
    function patch(payload: unknown, characteristicId: number | string = 3) {
        return app.inject({
            method: 'PATCH',
            url: `/characters/characteristics/${characteristicId}`,
            payload: payload as object,
        });
    }

    it.each([
        [{ value: 35 }],
        [{ advancement: 5 }],
        [{ value: 35, advancement: 5 }],
    ])('200 with %o', async (body) => {
        mockCharactersService.updateCharacteristic.mockResolvedValue(undefined);

        const response = await patch(body);

        expect(response.statusCode).toBe(200);
        expect(response.json()).toEqual({ message: 'updated' });
        expect(mockCharactersService.updateCharacteristic).toHaveBeenCalledWith(
            'userId',
            3,
            body,
        );
    });

    it.each([
        ['an empty body', {}, 3],
        ['a negative value', { value: -1 }, 3],
        ['a non integer value', { value: 1.5 }, 3],
        ['an invalid id', { value: 30 }, 0],
    ])('400 with %s', async (_case, body, characteristicId) => {
        const response = await patch(body, characteristicId);

        expect(response.statusCode).toBe(400);
        expect(
            mockCharactersService.updateCharacteristic,
        ).not.toHaveBeenCalled();
    });

    it.each([
        [404, new CharacteristicNotFoundError(3)],
        [404, new ActiveCharacterNotFoundError('userId')],
        [500, new Error()],
    ])('%i when the service throws', async (status, error) => {
        mockCharactersService.updateCharacteristic.mockRejectedValue(error);

        const response = await patch({ value: 30 });

        expect(response.statusCode).toBe(status);
    });
});

describe('PATCH /characters', () => {
    function patch(payload: unknown) {
        return app.inject({
            method: 'PATCH',
            url: '/characters',
            payload: payload as object,
        });
    }

    it('200 with several stats', async () => {
        mockCharactersService.updateStats.mockResolvedValue(undefined);
        const body = { healthCurrent: 5, fortuneCurrent: 0, moneyGold: 12 };

        const response = await patch(body);

        expect(response.statusCode).toBe(200);
        expect(response.json()).toEqual({ message: 'updated' });
        expect(mockCharactersService.updateStats).toHaveBeenCalledWith(
            'userId',
            body,
        );
    });

    it.each(CHARACTER_STAT_FIELDS)('accepts %s', async (field) => {
        mockCharactersService.updateStats.mockResolvedValue(undefined);

        const response = await patch({ [field]: 3 });

        expect(response.statusCode).toBe(200);
    });

    it.each([
        ['an empty body', {}],
        ['a negative value', { healthCurrent: -1 }],
        ['negative Sin Points', { sin: -1 }],
        ['a non integer value', { expActual: 1.5 }],
        ['a movement of 0', { movement: 0 }],
    ])('400 with %s', async (_case, body) => {
        const response = await patch(body);

        expect(response.statusCode).toBe(400);
        expect(mockCharactersService.updateStats).not.toHaveBeenCalled();
    });

    it('strips the total experience, derived from expActual + expSpent', async () => {
        mockCharactersService.updateStats.mockRejectedValue(
            new NothingToUpdateError(),
        );

        const response = await patch({ expTotal: 10 });

        expect(response.statusCode).toBe(400);
        expect(mockCharactersService.updateStats).toHaveBeenCalledWith(
            'userId',
            {},
        );
    });

    it('strips the max of the pools, computed by the backend', async () => {
        mockCharactersService.updateStats.mockResolvedValue(undefined);

        await patch({
            healthCurrent: 5,
            healthMax: 20,
            fortuneMax: 4,
            resolveMax: 4,
        });

        expect(mockCharactersService.updateStats).toHaveBeenCalledWith(
            'userId',
            { healthCurrent: 5 },
        );
    });

    it('ignores fields that are not stats', async () => {
        mockCharactersService.updateStats.mockResolvedValue(undefined);

        await patch({ healthCurrent: 5, name: 'Otto', raceId: 2 });

        expect(mockCharactersService.updateStats).toHaveBeenCalledWith(
            'userId',
            { healthCurrent: 5 },
        );
    });

    it.each([
        [404, new ActiveCharacterNotFoundError('userId')],
        [500, new Error()],
    ])('%i when the service throws', async (status, error) => {
        mockCharactersService.updateStats.mockRejectedValue(error);

        const response = await patch({ healthCurrent: 5 });

        expect(response.statusCode).toBe(status);
    });
});

describe('DELETE /characters/abilities/:specializationId', () => {
    function remove(specializationId: number | string) {
        return app.inject({
            method: 'DELETE',
            url: `/characters/abilities/${specializationId}`,
        });
    }

    it('200', async () => {
        mockCharactersService.removeAbility.mockResolvedValue(undefined);

        const response = await remove(7);

        expect(response.statusCode).toBe(200);
        expect(response.json()).toEqual({ message: 'deleted' });
        expect(mockCharactersService.removeAbility).toHaveBeenCalledWith(
            'userId',
            7,
        );
    });

    it.each([0, 'abc'])('400 with id %s', async (id) => {
        const response = await remove(id);

        expect(response.statusCode).toBe(400);
        expect(mockCharactersService.removeAbility).not.toHaveBeenCalled();
    });

    it.each([
        [400, new AbilityNotRemovableError(7)],
        [404, new AbilitySpecializationNotFoundError(7)],
        [404, new AbilityNotOwnedError(7)],
        [404, new ActiveCharacterNotFoundError('userId')],
        [500, new Error()],
    ])('%i when the service throws', async (status, error) => {
        mockCharactersService.removeAbility.mockRejectedValue(error);

        const response = await remove(7);

        expect(response.statusCode).toBe(status);
    });
});

describe('PATCH /characters/abilities/:specializationId', () => {
    function patch(payload: unknown, specializationId: number | string = 7) {
        return app.inject({
            method: 'PATCH',
            url: `/characters/abilities/${specializationId}`,
            payload: payload as object,
        });
    }

    it('200', async () => {
        mockCharactersService.updateAbilityAdvancement.mockResolvedValue(
            undefined,
        );

        const response = await patch({ advancement: 10 });

        expect(response.statusCode).toBe(200);
        expect(response.json()).toEqual({ message: 'updated' });
        expect(
            mockCharactersService.updateAbilityAdvancement,
        ).toHaveBeenCalledWith('userId', 7, 10);
    });

    it.each([
        ['a missing advancement', {}, 7],
        ['a negative advancement', { advancement: -1 }, 7],
        ['a non integer advancement', { advancement: 1.5 }, 7],
        ['an invalid id', { advancement: 5 }, 0],
    ])('400 with %s', async (_case, body, id) => {
        const response = await patch(body, id);

        expect(response.statusCode).toBe(400);
        expect(
            mockCharactersService.updateAbilityAdvancement,
        ).not.toHaveBeenCalled();
    });

    it.each([
        [404, new AbilitySpecializationNotFoundError(7)],
        [404, new AbilityNotOwnedError(7)],
        [404, new ActiveCharacterNotFoundError('userId')],
        [500, new Error()],
    ])('%i when the service throws', async (status, error) => {
        mockCharactersService.updateAbilityAdvancement.mockRejectedValue(error);

        const response = await patch({ advancement: 5 });

        expect(response.statusCode).toBe(status);
    });
});

describe('GET /characters/talents/available', () => {
    const available: AvailableTalent[] = [
        {
            id: 9,
            talentId: 37,
            name: 'Etichetta (Gruppo)',
            specialization: 'Nobiltà',
            group: true,
            tests: 'Affascinare e Pettegolezzi (limitati al gruppo scelto)',
            max: {
                type: 'characteristic_bonus',
                value: null,
                characteristic: { id: 10, name: 'Socialità' },
            },
            automatic: '+5 a Socialità',
        },
    ];

    function get() {
        return app.inject({
            method: 'GET',
            url: '/characters/talents/available',
        });
    }

    it('200', async () => {
        mockCharactersService.findAvailableTalents.mockResolvedValue(available);

        const response = await get();

        expect(response.statusCode).toBe(200);
        expect(response.json()).toEqual(available);
        expect(mockCharactersService.findAvailableTalents).toHaveBeenCalledWith(
            'userId',
        );
    });

    it.each([
        [404, new ActiveCharacterNotFoundError('userId')],
        [500, new Error()],
    ])('%i when the service throws', async (status, error) => {
        mockCharactersService.findAvailableTalents.mockRejectedValue(error);

        const response = await get();

        expect(response.statusCode).toBe(status);
    });
});

describe('POST /characters/talents', () => {
    function postTalent(payload: unknown) {
        return app.inject({
            method: 'POST',
            url: '/characters/talents',
            payload: payload as object,
        });
    }

    it('201', async () => {
        mockCharactersService.addTalent.mockResolvedValue(undefined);

        const response = await postTalent({ specializationId: 9 });

        expect(response.statusCode).toBe(201);
        expect(response.json()).toEqual({ message: 'created' });
        expect(mockCharactersService.addTalent).toHaveBeenCalledWith(
            'userId',
            9,
        );
    });

    it.each([
        ['an invalid id', { specializationId: 0 }],
        ['a missing id', {}],
    ])('400 with %s', async (_case, payload) => {
        const response = await postTalent(payload);

        expect(response.statusCode).toBe(400);
        expect(mockCharactersService.addTalent).not.toHaveBeenCalled();
    });

    it.each([
        [400, new TalentNotAddableError(9)],
        [404, new TalentSpecializationNotFoundError(9)],
        [404, new ActiveCharacterNotFoundError('userId')],
        [409, new TalentAlreadyOwnedError(9)],
        [500, new Error()],
    ])('%i when the service throws', async (status, error) => {
        mockCharactersService.addTalent.mockRejectedValue(error);

        const response = await postTalent({ specializationId: 9 });

        expect(response.statusCode).toBe(status);
    });
});

describe('PATCH /characters/talents/:specializationId', () => {
    function patch(payload: unknown, specializationId: number | string = 9) {
        return app.inject({
            method: 'PATCH',
            url: `/characters/talents/${specializationId}`,
            payload: payload as object,
        });
    }

    it('200', async () => {
        mockCharactersService.updateTalentAdvancement.mockResolvedValue(
            undefined,
        );

        const response = await patch({ advancement: 3 });

        expect(response.statusCode).toBe(200);
        expect(response.json()).toEqual({ message: 'updated' });
        expect(
            mockCharactersService.updateTalentAdvancement,
        ).toHaveBeenCalledWith('userId', 9, 3);
    });

    it.each([
        ['a missing advancement', {}, 9],
        ['a zero advancement', { advancement: 0 }, 9],
        ['a non integer advancement', { advancement: 1.5 }, 9],
        ['an invalid id', { advancement: 2 }, 0],
    ])('400 with %s', async (_case, body, id) => {
        const response = await patch(body, id);

        expect(response.statusCode).toBe(400);
        expect(
            mockCharactersService.updateTalentAdvancement,
        ).not.toHaveBeenCalled();
    });

    it.each([
        [404, new TalentNotOwnedError(9)],
        [404, new ActiveCharacterNotFoundError('userId')],
        [500, new Error()],
    ])('%i when the service throws', async (status, error) => {
        mockCharactersService.updateTalentAdvancement.mockRejectedValue(error);

        const response = await patch({ advancement: 2 });

        expect(response.statusCode).toBe(status);
    });
});

describe('PUT /characters/career', () => {
    function put(payload: unknown) {
        return app.inject({
            method: 'PUT',
            url: '/characters/career',
            payload: payload as object,
        });
    }

    it('200', async () => {
        mockCharactersService.setCareer.mockResolvedValue(undefined);

        const response = await put({ careerId: 12, level: 2 });

        expect(response.statusCode).toBe(200);
        expect(response.json()).toEqual({ message: 'updated' });
        expect(mockCharactersService.setCareer).toHaveBeenCalledWith('userId', {
            careerId: 12,
            level: 2,
        });
    });

    it.each([
        ['a missing career', { level: 1 }],
        ['a missing level', { careerId: 12 }],
        ['a zero level', { careerId: 12, level: 0 }],
        ['an invalid career', { careerId: 0, level: 1 }],
    ])('400 with %s', async (_case, body) => {
        const response = await put(body);

        expect(response.statusCode).toBe(400);
        expect(mockCharactersService.setCareer).not.toHaveBeenCalled();
    });

    it.each([
        [404, new CareerLevelNotFoundError(12, 5)],
        [404, new ActiveCharacterNotFoundError('userId')],
        [500, new Error()],
    ])('%i when the service throws', async (status, error) => {
        mockCharactersService.setCareer.mockRejectedValue(error);

        const response = await put({ careerId: 12, level: 5 });

        expect(response.statusCode).toBe(status);
    });
});

describe('DELETE /characters/careers/:careerId', () => {
    function del(careerId: string) {
        return app.inject({
            method: 'DELETE',
            url: `/characters/careers/${careerId}`,
        });
    }

    it('200', async () => {
        mockCharactersService.removeCareer.mockResolvedValue(undefined);

        const response = await del('14');

        expect(response.statusCode).toBe(200);
        expect(response.json()).toEqual({ message: 'deleted' });
        expect(mockCharactersService.removeCareer).toHaveBeenCalledWith(
            'userId',
            14,
        );
    });

    it.each(['0', 'abc'])('400 with career %s', async (careerId) => {
        const response = await del(careerId);

        expect(response.statusCode).toBe(400);
        expect(mockCharactersService.removeCareer).not.toHaveBeenCalled();
    });

    it.each([
        [404, new CareerNotTakenError(14)],
        [404, new ActiveCharacterNotFoundError('userId')],
        [409, new OnlyCareerNotRemovableError(14)],
        [500, new Error()],
    ])('%i when the service throws', async (status, error) => {
        mockCharactersService.removeCareer.mockRejectedValue(error);

        const response = await del('14');

        expect(response.statusCode).toBe(status);
    });
});

describe('DELETE /characters/talents/:specializationId', () => {
    function remove(specializationId: number | string) {
        return app.inject({
            method: 'DELETE',
            url: `/characters/talents/${specializationId}`,
        });
    }

    it('200', async () => {
        mockCharactersService.removeTalent.mockResolvedValue(undefined);

        const response = await remove(9);

        expect(response.statusCode).toBe(200);
        expect(response.json()).toEqual({ message: 'deleted' });
        expect(mockCharactersService.removeTalent).toHaveBeenCalledWith(
            'userId',
            9,
        );
    });

    it.each([0, 'abc'])('400 with id %s', async (id) => {
        const response = await remove(id);

        expect(response.statusCode).toBe(400);
        expect(mockCharactersService.removeTalent).not.toHaveBeenCalled();
    });

    it.each([
        [404, new TalentNotOwnedError(9)],
        [404, new ActiveCharacterNotFoundError('userId')],
        [500, new Error()],
    ])('%i when the service throws', async (status, error) => {
        mockCharactersService.removeTalent.mockRejectedValue(error);

        const response = await remove(9);

        expect(response.statusCode).toBe(status);
    });
});

describe('DELETE /characters', () => {
    function remove() {
        return app.inject({ method: 'DELETE', url: '/characters' });
    }

    it('200', async () => {
        mockCharactersService.deleteCharacter.mockResolvedValue(undefined);

        const response = await remove();

        expect(response.statusCode).toBe(200);
        expect(response.json()).toEqual({ message: 'deleted' });
        expect(mockCharactersService.deleteCharacter).toHaveBeenCalledWith(
            'userId',
        );
    });

    it.each([
        [404, new ActiveCharacterNotFoundError('userId')],
        [500, new Error()],
    ])('%i when the service throws', async (status, error) => {
        mockCharactersService.deleteCharacter.mockRejectedValue(error);

        const response = await remove();

        expect(response.statusCode).toBe(status);
    });
});

describe('POST /characters/items', () => {
    function add(payload: object) {
        return app.inject({
            method: 'POST',
            url: '/characters/items',
            payload,
        });
    }

    it('201 with the new id', async () => {
        mockCharactersService.addItem.mockResolvedValue({ id: 7 });

        const response = await add({ name: 'Corda', priceSilver: 10 });

        expect(response.statusCode).toBe(201);
        expect(response.json()).toEqual({ id: 7 });
        expect(mockCharactersService.addItem).toHaveBeenCalledWith('userId', {
            name: 'Corda',
            priceSilver: 10,
        });
    });

    it('keeps a price part of 0 (not turned into null)', async () => {
        mockCharactersService.addItem.mockResolvedValue({ id: 7 });

        await add({ name: 'Corda', priceGold: 0, priceSilver: null });

        expect(mockCharactersService.addItem).toHaveBeenCalledWith('userId', {
            name: 'Corda',
            priceGold: 0,
            priceSilver: null,
        });
    });

    it.each([
        ['no name', {}],
        ['an empty name', { name: '' }],
        ['a blank name', { name: '   ' }],
        ['quantity 0', { name: 'Corda', quantity: 0 }],
        ['a negative price', { name: 'Corda', priceGold: -1 }],
    ])('400 with %s', async (_, payload) => {
        const response = await add(payload);

        expect(response.statusCode).toBe(400);
        expect(mockCharactersService.addItem).not.toHaveBeenCalled();
    });

    it.each([
        [409, new ItemNameTakenError('Corda')],
        [404, new ActiveCharacterNotFoundError('userId')],
        [500, new Error()],
    ])('%i when the service throws', async (status, error) => {
        mockCharactersService.addItem.mockRejectedValue(error);

        const response = await add({ name: 'Corda' });

        expect(response.statusCode).toBe(status);
    });
});

describe('PATCH /characters/items/:itemId', () => {
    function patch(itemId: number | string, payload: object) {
        return app.inject({
            method: 'PATCH',
            url: `/characters/items/${itemId}`,
            payload,
        });
    }

    it('200, a null price part clears it', async () => {
        mockCharactersService.updateItem.mockResolvedValue(undefined);

        const response = await patch(7, { quantity: 3, priceGold: null });

        expect(response.statusCode).toBe(200);
        expect(response.json()).toEqual({ message: 'updated' });
        expect(mockCharactersService.updateItem).toHaveBeenCalledWith(
            'userId',
            7,
            { quantity: 3, priceGold: null },
        );
    });

    it.each([
        ['an empty body', 7, {}],
        ['quantity 0', 7, { quantity: 0 }],
        ['a blank name', 7, { name: ' ' }],
        ['id 0', 0, { quantity: 1 }],
    ])('400 with %s', async (_, id, payload) => {
        const response = await patch(id, payload);

        expect(response.statusCode).toBe(400);
        expect(mockCharactersService.updateItem).not.toHaveBeenCalled();
    });

    it.each([
        [404, new ItemNotFoundError(7)],
        [409, new ItemNameTakenError('Corda')],
        [500, new Error()],
    ])('%i when the service throws', async (status, error) => {
        mockCharactersService.updateItem.mockRejectedValue(error);

        const response = await patch(7, { name: 'Corda' });

        expect(response.statusCode).toBe(status);
    });
});

describe('DELETE /characters/items/:itemId', () => {
    function remove(itemId: number | string) {
        return app.inject({
            method: 'DELETE',
            url: `/characters/items/${itemId}`,
        });
    }

    it('200', async () => {
        mockCharactersService.removeItem.mockResolvedValue(undefined);

        const response = await remove(7);

        expect(response.statusCode).toBe(200);
        expect(response.json()).toEqual({ message: 'deleted' });
        expect(mockCharactersService.removeItem).toHaveBeenCalledWith(
            'userId',
            7,
        );
    });

    it.each([0, 'abc'])('400 with id %s', async (id) => {
        const response = await remove(id);

        expect(response.statusCode).toBe(400);
    });

    it.each([
        [404, new ItemNotFoundError(7)],
        [500, new Error()],
    ])('%i when the service throws', async (status, error) => {
        mockCharactersService.removeItem.mockRejectedValue(error);

        const response = await remove(7);

        expect(response.statusCode).toBe(status);
    });
});
