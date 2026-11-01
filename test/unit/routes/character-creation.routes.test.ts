import characterCreationRoutes from '@/routes/character-creation.routes.js';
import type { RaceCreationOption } from '@/service/character-creation.service.js';
import type { FastifyInstance } from 'fastify';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { initApp } from '../utils/unit.test.utils.js';

let app: FastifyInstance;

const mockCharacterCreationService = {
    getRaces: vi.fn(),
};

const race: RaceCreationOption = {
    id: 1,
    name: 'Umano',
    characteristics: [
        { id: 1, name: 'Abilità di Combattimento', modifier: 20 },
    ],
    woundsUseStrength: true,
    fate: 2,
    resilience: 1,
    extraPoints: 3,
    movement: 4,
    abilities: [
        {
            id: 5,
            abilityId: 2,
            name: 'Affascinare',
            specialization: null,
            anySpecialization: false,
            basic: true,
            characteristic: { id: 10, name: 'Socialità' },
        },
    ],
    talents: [
        {
            id: 40,
            talentId: 20,
            name: 'Predestinato',
            specialization: null,
            anySpecialization: false,
            description: 'description',
        },
    ],
    talentChoices: [
        {
            id: 1,
            options: [
                {
                    id: 41,
                    talentId: 21,
                    name: 'Cortese',
                    specialization: null,
                    anySpecialization: false,
                    description: 'description',
                },
            ],
        },
    ],
    randomTalents: 3,
};

beforeAll(async () => {
    app = initApp(
        { characterCreationService: mockCharacterCreationService },
        characterCreationRoutes,
    );
    await app.ready();
});

beforeEach(() => {
    vi.clearAllMocks();
});

describe('GET /character-creation/races', () => {
    it('200', async () => {
        mockCharacterCreationService.getRaces.mockResolvedValue([race]);
        const response = await app.inject({
            method: 'GET',
            url: '/character-creation/races',
        });
        expect(response.statusCode).toBe(200);
        expect(response.json()).toEqual([race]);
        expect(mockCharacterCreationService.getRaces).toHaveBeenCalledOnce();
    });

    it('500 when server error', async () => {
        mockCharacterCreationService.getRaces.mockRejectedValue(new Error());
        const response = await app.inject({
            method: 'GET',
            url: '/character-creation/races',
        });
        expect(response.statusCode).toBe(500);
        expect(response.json()).toEqual({ message: 'Internal server error' });
    });
});
