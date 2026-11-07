import {
    ActiveCharacterExistsError,
    InvalidCharacterCreationError,
} from '@/errors/characters.errors.js';
import { RaceNotFoundError } from '@/errors/races.errors.js';
import charactersRoutes from '@/routes/characters.routes.js';
import type { CreateCharacterInput } from '@/service/characters.service.js';
import type { FastifyInstance } from 'fastify';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { initApp } from '../utils/unit.test.utils.js';

let app: FastifyInstance;

const mockCharactersService = {
    createCharacter: vi.fn(),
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
