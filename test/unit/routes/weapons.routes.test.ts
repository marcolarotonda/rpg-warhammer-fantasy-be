import { ActiveCharacterNotFoundError } from '@/errors/characters.errors.js';
import {
    CharacterWeaponNotFoundError,
    InvalidWeaponError,
    WeaponNotFoundError,
} from '@/errors/equipment.errors.js';
import weaponsRoutes from '@/routes/weapons.routes.js';
import type { CatalogueWeapon } from '@/service/weapons.service.js';
import type { FastifyInstance } from 'fastify';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { initApp } from '../utils/unit.test.utils.js';

let app: FastifyInstance;

const mockWeaponsService = {
    findCatalogue: vi.fn(),
    findQualities: vi.fn(),
    addFromCatalogue: vi.fn(),
    addCustom: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
};

beforeAll(async () => {
    app = initApp({ weaponsService: mockWeaponsService }, weaponsRoutes);
    await app.ready();
});

beforeEach(() => {
    vi.clearAllMocks();
});

const shield: CatalogueWeapon = {
    id: 1,
    name: 'Scudo',
    group: 'Armi Base',
    kind: 'melee',
    twoHanded: false,
    reach: 'Molto Corta',
    range: null,
    damage: 2,
    damageAddsSb: true,
    encumbrance: 1,
    priceGold: 2,
    priceSilver: null,
    priceCopper: null,
    availability: 'Comune',
    notes: null,
    qualities: [
        {
            id: 7,
            name: 'Scudo',
            kind: 'quality',
            graded: true,
            grade: 2,
            description: 'PA in parata',
        },
    ],
};

describe('GET /weapons', () => {
    it('200 with the catalogue', async () => {
        mockWeaponsService.findCatalogue.mockResolvedValue([shield]);

        const response = await app.inject({ method: 'GET', url: '/weapons' });

        expect(response.statusCode).toBe(200);
        expect(response.json()).toEqual([shield]);
    });
});

describe('GET /weapons/qualities', () => {
    it('200 with the qualities', async () => {
        const quality = {
            id: 7,
            name: 'Scudo',
            kind: 'quality',
            graded: true,
            appliesTo: 'weapon',
            description: 'PA in parata',
        };
        mockWeaponsService.findQualities.mockResolvedValue([quality]);

        const response = await app.inject({
            method: 'GET',
            url: '/weapons/qualities',
        });

        expect(response.statusCode).toBe(200);
        expect(response.json()).toEqual([quality]);
    });
});

describe('POST /characters/weapons', () => {
    function add(payload: object) {
        return app.inject({
            method: 'POST',
            url: '/characters/weapons',
            payload,
        });
    }

    it('201 copying a catalogue weapon', async () => {
        mockWeaponsService.addFromCatalogue.mockResolvedValue({ id: 5 });

        const response = await add({ weaponId: 1 });

        expect(response.statusCode).toBe(201);
        expect(response.json()).toEqual({ id: 5 });
        expect(mockWeaponsService.addFromCatalogue).toHaveBeenCalledWith(
            'userId',
            1,
        );
    });

    it.each([{}, { weaponId: 0 }])('400 with %j', async (payload) => {
        const response = await add(payload);

        expect(response.statusCode).toBe(400);
        expect(mockWeaponsService.addFromCatalogue).not.toHaveBeenCalled();
    });

    it.each([
        [404, new WeaponNotFoundError(1)],
        [404, new ActiveCharacterNotFoundError('userId')],
        [500, new Error()],
    ])('%i when the service throws', async (status, error) => {
        mockWeaponsService.addFromCatalogue.mockRejectedValue(error);

        const response = await add({ weaponId: 1 });

        expect(response.statusCode).toBe(status);
    });
});

describe('POST /characters/weapons/custom', () => {
    function add(payload: object) {
        return app.inject({
            method: 'POST',
            url: '/characters/weapons/custom',
            payload,
        });
    }

    const custom = {
        name: 'Spada di Sigmar',
        group: 'Armi Base',
        kind: 'melee',
        reach: 'Media',
        damage: 5,
        damageAddsSb: true,
        qualities: [{ qualityId: 3 }, { qualityId: 7, grade: 2 }],
    };

    it('201 with a custom weapon', async () => {
        mockWeaponsService.addCustom.mockResolvedValue({ id: 6 });

        const response = await add(custom);

        expect(response.statusCode).toBe(201);
        expect(response.json()).toEqual({ id: 6 });
        expect(mockWeaponsService.addCustom).toHaveBeenCalledWith(
            'userId',
            custom,
        );
    });

    it('keeps null values (not turned into 0 or "")', async () => {
        mockWeaponsService.addCustom.mockResolvedValue({ id: 6 });

        await add({
            ...custom,
            damage: null,
            priceGold: null,
            range: null,
            reach: null,
        });

        expect(mockWeaponsService.addCustom).toHaveBeenCalledWith(
            'userId',
            expect.objectContaining({
                damage: null,
                priceGold: null,
                range: null,
                reach: null,
            }),
        );
    });

    it.each([
        ['no name', { ...custom, name: undefined }],
        ['a blank name', { ...custom, name: '  ' }],
        ['no group', { ...custom, group: undefined }],
        ['no kind', { ...custom, kind: undefined }],
        ['an unknown kind', { ...custom, kind: 'magic' }],
        ['an unknown reach', { ...custom, reach: 'Lunghissima' }],
        ['a negative price', { ...custom, priceSilver: -1 }],
        [
            'a grade of 0',
            { ...custom, qualities: [{ qualityId: 7, grade: 0 }] },
        ],
    ])('400 with %s', async (_, payload) => {
        const response = await add(payload);

        expect(response.statusCode).toBe(400);
        expect(mockWeaponsService.addCustom).not.toHaveBeenCalled();
    });

    it('400 when the service rejects the weapon', async () => {
        mockWeaponsService.addCustom.mockRejectedValue(
            new InvalidWeaponError('a melee weapon has no range'),
        );

        const response = await add(custom);

        expect(response.statusCode).toBe(400);
    });
});

describe('PATCH /characters/weapons/:characterWeaponId', () => {
    function patch(id: number | string, payload: object) {
        return app.inject({
            method: 'PATCH',
            url: `/characters/weapons/${id}`,
            payload,
        });
    }

    it('200', async () => {
        mockWeaponsService.update.mockResolvedValue(undefined);

        const response = await patch(5, { damage: 3, priceGold: null });

        expect(response.statusCode).toBe(200);
        expect(response.json()).toEqual({ message: 'updated' });
        expect(mockWeaponsService.update).toHaveBeenCalledWith('userId', 5, {
            damage: 3,
            priceGold: null,
        });
    });

    it('200 marking it wielded', async () => {
        mockWeaponsService.update.mockResolvedValue(undefined);

        const response = await patch(5, { wielded: true });

        expect(response.statusCode).toBe(200);
        expect(mockWeaponsService.update).toHaveBeenCalledWith('userId', 5, {
            wielded: true,
        });
    });

    it.each([
        ['an empty body', 5, {}],
        ['id 0', 0, { damage: 3 }],
        ['a blank group', 5, { group: ' ' }],
    ])('400 with %s', async (_, id, payload) => {
        const response = await patch(id, payload);

        expect(response.statusCode).toBe(400);
        expect(mockWeaponsService.update).not.toHaveBeenCalled();
    });

    it.each([
        [404, new CharacterWeaponNotFoundError(5)],
        [400, new InvalidWeaponError('x')],
        [500, new Error()],
    ])('%i when the service throws', async (status, error) => {
        mockWeaponsService.update.mockRejectedValue(error);

        const response = await patch(5, { damage: 3 });

        expect(response.statusCode).toBe(status);
    });
});

describe('DELETE /characters/weapons/:characterWeaponId', () => {
    function remove(id: number | string) {
        return app.inject({
            method: 'DELETE',
            url: `/characters/weapons/${id}`,
        });
    }

    it('200', async () => {
        mockWeaponsService.remove.mockResolvedValue(undefined);

        const response = await remove(5);

        expect(response.statusCode).toBe(200);
        expect(mockWeaponsService.remove).toHaveBeenCalledWith('userId', 5);
    });

    it('400 with id 0', async () => {
        const response = await remove(0);

        expect(response.statusCode).toBe(400);
    });

    it('404 when the character does not have it', async () => {
        mockWeaponsService.remove.mockRejectedValue(
            new CharacterWeaponNotFoundError(5),
        );

        const response = await remove(5);

        expect(response.statusCode).toBe(404);
    });
});
