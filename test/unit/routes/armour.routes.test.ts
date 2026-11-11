import {
    ArmourNotFoundError,
    CharacterArmourNotFoundError,
    InvalidArmourError,
} from '@/errors/equipment.errors.js';
import armourRoutes from '@/routes/armour.routes.js';
import type { CatalogueArmour } from '@/service/armour.service.js';
import type { FastifyInstance } from 'fastify';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { initApp } from '../utils/unit.test.utils.js';

let app: FastifyInstance;

const mockArmourService = {
    findCatalogue: vi.fn(),
    findQualities: vi.fn(),
    addFromCatalogue: vi.fn(),
    addCustom: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
};

beforeAll(async () => {
    app = initApp({ armourService: mockArmourService }, armourRoutes);
    await app.ready();
});

beforeEach(() => {
    vi.clearAllMocks();
});

const hauberk: CatalogueArmour = {
    id: 1,
    name: 'Usbergo',
    group: 'Maglia',
    coversHead: false,
    coversArms: true,
    coversBody: true,
    coversLegs: false,
    ap: 2,
    penalty: null,
    encumbrance: 3,
    priceGold: 3,
    priceSilver: null,
    priceCopper: null,
    availability: 'Comune',
    notes: null,
    qualities: [
        {
            id: 4,
            name: 'Flessibile',
            kind: 'quality',
            graded: false,
            grade: null,
            description: 'Sotto altre armature',
        },
    ],
};

describe('GET /armour', () => {
    it('200 with the catalogue', async () => {
        mockArmourService.findCatalogue.mockResolvedValue([hauberk]);

        const response = await app.inject({ method: 'GET', url: '/armour' });

        expect(response.statusCode).toBe(200);
        expect(response.json()).toEqual([hauberk]);
    });
});

describe('GET /armour/qualities', () => {
    it('200 with the qualities', async () => {
        mockArmourService.findQualities.mockResolvedValue([]);

        const response = await app.inject({
            method: 'GET',
            url: '/armour/qualities',
        });

        expect(response.statusCode).toBe(200);
        expect(response.json()).toEqual([]);
    });
});

describe('POST /characters/armour', () => {
    function add(payload: object) {
        return app.inject({
            method: 'POST',
            url: '/characters/armour',
            payload,
        });
    }

    it('201 copying a catalogue armour', async () => {
        mockArmourService.addFromCatalogue.mockResolvedValue({ id: 5 });

        const response = await add({ armourId: 1 });

        expect(response.statusCode).toBe(201);
        expect(response.json()).toEqual({ id: 5 });
        expect(mockArmourService.addFromCatalogue).toHaveBeenCalledWith(
            'userId',
            1,
        );
    });

    it('400 without armourId', async () => {
        const response = await add({});

        expect(response.statusCode).toBe(400);
    });

    it('404 for an unknown armour', async () => {
        mockArmourService.addFromCatalogue.mockRejectedValue(
            new ArmourNotFoundError(1),
        );

        const response = await add({ armourId: 1 });

        expect(response.statusCode).toBe(404);
    });
});

describe('POST /characters/armour/custom', () => {
    function add(payload: object) {
        return app.inject({
            method: 'POST',
            url: '/characters/armour/custom',
            payload,
        });
    }

    const custom = {
        name: 'Corazza di famiglia',
        group: 'Piastre',
        coversBody: true,
        ap: 3,
        penalty: null,
        qualities: [{ qualityId: 3, grade: 2 }],
    };

    it('201 with a custom armour, keeping null values', async () => {
        mockArmourService.addCustom.mockResolvedValue({ id: 6 });

        const response = await add({ ...custom, priceGold: null });

        expect(response.statusCode).toBe(201);
        expect(mockArmourService.addCustom).toHaveBeenCalledWith('userId', {
            ...custom,
            priceGold: null,
        });
    });

    it.each([
        ['no name', { ...custom, name: undefined }],
        ['a blank group', { ...custom, group: ' ' }],
        ['no AP', { ...custom, ap: undefined }],
        ['negative AP', { ...custom, ap: -1 }],
    ])('400 with %s', async (_, payload) => {
        const response = await add(payload);

        expect(response.statusCode).toBe(400);
        expect(mockArmourService.addCustom).not.toHaveBeenCalled();
    });

    it('400 when the service rejects it', async () => {
        mockArmourService.addCustom.mockRejectedValue(
            new InvalidArmourError('it covers no location'),
        );

        const response = await add(custom);

        expect(response.statusCode).toBe(400);
    });
});

describe('PATCH /characters/armour/:characterArmourId', () => {
    function patch(id: number, payload: object) {
        return app.inject({
            method: 'PATCH',
            url: `/characters/armour/${id}`,
            payload,
        });
    }

    it('200', async () => {
        mockArmourService.update.mockResolvedValue(undefined);

        const response = await patch(5, { ap: 1, penalty: null });

        expect(response.statusCode).toBe(200);
        expect(mockArmourService.update).toHaveBeenCalledWith('userId', 5, {
            ap: 1,
            penalty: null,
        });
    });

    it('200 marking it worn', async () => {
        mockArmourService.update.mockResolvedValue(undefined);

        const response = await patch(5, { worn: true });

        expect(response.statusCode).toBe(200);
        expect(mockArmourService.update).toHaveBeenCalledWith('userId', 5, {
            worn: true,
        });
    });

    it.each([
        ['an empty body', 5, {}],
        ['id 0', 0, { ap: 1 }],
    ])('400 with %s', async (_, id, payload) => {
        const response = await patch(id, payload);

        expect(response.statusCode).toBe(400);
    });

    it('404 when the character does not have it', async () => {
        mockArmourService.update.mockRejectedValue(
            new CharacterArmourNotFoundError(5),
        );

        const response = await patch(5, { ap: 1 });

        expect(response.statusCode).toBe(404);
    });
});

describe('DELETE /characters/armour/:characterArmourId', () => {
    it('200', async () => {
        mockArmourService.remove.mockResolvedValue(undefined);

        const response = await app.inject({
            method: 'DELETE',
            url: '/characters/armour/5',
        });

        expect(response.statusCode).toBe(200);
        expect(mockArmourService.remove).toHaveBeenCalledWith('userId', 5);
    });
});
