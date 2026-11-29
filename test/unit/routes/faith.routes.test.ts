import {
    CharacterMiracleNotFoundError,
    InvocationMissingError,
    MiracleAlreadyOwnedError,
    MiracleNotFoundError,
} from '@/errors/faith.errors.js';
import faithRoutes from '@/routes/faith.routes.js';
import type { FastifyInstance } from 'fastify';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { initApp } from '../utils/unit.test.utils.js';

let app: FastifyInstance;

const mockFaithService = {
    findForCharacter: vi.fn(),
    findAvailableMiracles: vi.fn(),
    addMiracle: vi.fn(),
    removeMiracle: vi.fn(),
};

beforeAll(async () => {
    app = initApp({ faithService: mockFaithService }, faithRoutes);
    await app.ready();
});

beforeEach(() => {
    vi.clearAllMocks();
});

describe('GET /characters/miracles/available', () => {
    it('200 with the miracles and their cost', async () => {
        const miracle = {
            id: 1,
            name: 'Cometa a Due Code',
            range: 'Socialità metri',
            targets: 'Area d’Effetto',
            duration: 'Istantanea',
            description: 'Una cometa',
            cost: 100,
        };
        mockFaithService.findAvailableMiracles.mockResolvedValue([miracle]);

        const response = await app.inject({
            method: 'GET',
            url: '/characters/miracles/available',
        });

        expect(response.statusCode).toBe(200);
        expect(response.json()).toEqual([miracle]);
        expect(mockFaithService.findAvailableMiracles).toHaveBeenCalledWith(
            'userId',
        );
    });

    it('400 without Invocazione', async () => {
        mockFaithService.findAvailableMiracles.mockRejectedValue(
            new InvocationMissingError(),
        );

        const response = await app.inject({
            method: 'GET',
            url: '/characters/miracles/available',
        });

        expect(response.statusCode).toBe(400);
    });
});

describe('POST /characters/miracles', () => {
    function add(payload: object) {
        return app.inject({
            method: 'POST',
            url: '/characters/miracles',
            payload,
        });
    }

    it('201 adding a miracle', async () => {
        mockFaithService.addMiracle.mockResolvedValue(undefined);

        const response = await add({ miracleId: 3 });

        expect(response.statusCode).toBe(201);
        expect(mockFaithService.addMiracle).toHaveBeenCalledWith('userId', 3);
    });

    it.each([
        ['a missing id', {}],
        ['an id of 0', { miracleId: 0 }],
    ])('400 with %s', async (_case, body) => {
        const response = await add(body);

        expect(response.statusCode).toBe(400);
        expect(mockFaithService.addMiracle).not.toHaveBeenCalled();
    });

    it('strips the fields it does not know', async () => {
        mockFaithService.addMiracle.mockResolvedValue(undefined);

        const response = await add({ miracleId: 3, cultId: 1 });

        expect(response.statusCode).toBe(201);
        expect(mockFaithService.addMiracle).toHaveBeenCalledWith('userId', 3);
    });

    it.each([
        [404, new MiracleNotFoundError(3)],
        [409, new MiracleAlreadyOwnedError(3)],
    ])('%i when the service throws', async (status, error) => {
        mockFaithService.addMiracle.mockRejectedValue(error);

        const response = await add({ miracleId: 3 });

        expect(response.statusCode).toBe(status);
    });
});

describe('DELETE /characters/miracles/:miracleId', () => {
    it('200', async () => {
        mockFaithService.removeMiracle.mockResolvedValue(undefined);

        const response = await app.inject({
            method: 'DELETE',
            url: '/characters/miracles/3',
        });

        expect(response.statusCode).toBe(200);
        expect(mockFaithService.removeMiracle).toHaveBeenCalledWith(
            'userId',
            3,
        );
    });

    it('404 when the character does not have it', async () => {
        mockFaithService.removeMiracle.mockRejectedValue(
            new CharacterMiracleNotFoundError(3),
        );

        const response = await app.inject({
            method: 'DELETE',
            url: '/characters/miracles/3',
        });

        expect(response.statusCode).toBe(404);
    });
});
