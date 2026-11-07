import { CareerNotFoundError } from '@/errors/careers.errors.js';
import characterCreationRoutes from '@/routes/character-creation.routes.js';
import type {
    CareerCreationOption,
    RaceCreationOption,
} from '@/service/character-creation.service.js';
import type { FastifyInstance } from 'fastify';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { initApp } from '../utils/unit.test.utils.js';

let app: FastifyInstance;

const mockCharacterCreationService = {
    getRaces: vi.fn(),
    getRace: vi.fn(),
    getClasses: vi.fn(),
    getCareer: vi.fn(),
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

const career: CareerCreationOption = {
    id: 55,
    name: 'Soldato',
    class: { id: 7, name: 'Guerrieri' },
    levels: [
        {
            level: 1,
            name: 'Recluta',
            status: { tier: 'Argento', standing: 1 },
            characteristics: [{ id: 1, name: 'Abilità di Combattimento' }],
            abilities: race.abilities,
            abilityChoices: [{ id: 1, options: race.abilities }],
            talents: race.talents,
            talentChoices: race.talentChoices,
        },
    ],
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

describe('GET /character-creation/classes', () => {
    it('200', async () => {
        const classes = [
            {
                id: 7,
                name: 'Guerrieri',
                careers: [{ id: 55, name: 'Soldato' }],
            },
        ];
        mockCharacterCreationService.getClasses.mockResolvedValue(classes);
        const response = await app.inject({
            method: 'GET',
            url: '/character-creation/classes',
        });
        expect(response.statusCode).toBe(200);
        expect(response.json()).toEqual(classes);
        expect(mockCharacterCreationService.getClasses).toHaveBeenCalledOnce();
    });
});

describe('GET /character-creation/careers/:id', () => {
    it('200', async () => {
        mockCharacterCreationService.getCareer.mockResolvedValue(career);
        const response = await app.inject({
            method: 'GET',
            url: '/character-creation/careers/55',
        });
        expect(response.statusCode).toBe(200);
        expect(response.json()).toEqual(career);
        expect(mockCharacterCreationService.getCareer).toHaveBeenCalledWith(55);
    });

    it('404 when career not found', async () => {
        mockCharacterCreationService.getCareer.mockRejectedValue(
            new CareerNotFoundError(999),
        );
        const response = await app.inject({
            method: 'GET',
            url: '/character-creation/careers/999',
        });
        expect(response.statusCode).toBe(404);
        expect(response.json()).toEqual({ message: 'career 999 not found' });
    });

    it.each(['abc', '0'])('400 when id is %s', async (id) => {
        const response = await app.inject({
            method: 'GET',
            url: `/character-creation/careers/${id}`,
        });
        expect(response.statusCode).toBe(400);
        expect(mockCharacterCreationService.getCareer).not.toHaveBeenCalled();
    });
});
