import { CareerNotFoundError } from '@/errors/careers.errors.js';
import careersRoutes from '@/routes/careers.routes.js';
import type { FastifyInstance } from 'fastify';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { initApp } from '../utils/unit.test.utils.js';

let app: FastifyInstance;

const mockCareersService = {
    getClasses: vi.fn(),
    getCareer: vi.fn(),
};

const career = {
    id: 55,
    name: 'Soldato',
    class: { id: 7, name: 'Guerrieri' },
    levels: [
        {
            level: 1,
            name: 'Recluta',
            status: { tier: 'Argento', standing: 1 },
            characteristics: [{ id: 1, name: 'Abilità di Combattimento' }],
            abilities: [
                {
                    id: 158,
                    name: 'Suonare',
                    specialization: 'Fiffaro',
                    anySpecialization: false,
                    choiceGroup: 1,
                },
            ],
            talents: [
                {
                    id: 73,
                    name: 'Guerriero Nato',
                    specialization: null,
                    anySpecialization: false,
                    choiceGroup: null,
                },
            ],
        },
    ],
};

beforeAll(async () => {
    app = initApp({ careersService: mockCareersService }, careersRoutes);
    await app.ready();
});

beforeEach(async () => {
    vi.clearAllMocks();
});

describe('get classes', () => {
    it('200', async () => {
        const classes = [
            {
                id: 7,
                name: 'Guerrieri',
                careers: [{ id: 55, name: 'Soldato' }],
            },
        ];
        mockCareersService.getClasses.mockResolvedValue(classes);
        const response = await app.inject({
            method: 'GET',
            url: '/character-creation/classes',
        });
        expect(response.statusCode).toBe(200);
        expect(response.json()).toEqual(classes);
        expect(mockCareersService.getClasses).toHaveBeenCalledOnce();
    });
});

describe('get career', () => {
    it('200', async () => {
        mockCareersService.getCareer.mockResolvedValue(career);
        const response = await app.inject({
            method: 'GET',
            url: '/character-creation/careers/55',
        });
        expect(response.statusCode).toBe(200);
        expect(response.json()).toEqual(career);
        expect(mockCareersService.getCareer).toHaveBeenCalledWith(55);
    });
    it('404 when career not found', async () => {
        mockCareersService.getCareer.mockRejectedValue(
            new CareerNotFoundError(999),
        );
        const response = await app.inject({
            method: 'GET',
            url: '/character-creation/careers/999',
        });
        expect(response.statusCode).toBe(404);
        expect(response.json()).toEqual({ message: 'career 999 not found' });
    });
    it('400 when id is not a number', async () => {
        const response = await app.inject({
            method: 'GET',
            url: '/character-creation/careers/abc',
        });
        expect(response.statusCode).toBe(400);
        expect(mockCareersService.getCareer).not.toHaveBeenCalled();
    });
    it('400 when id is not positive', async () => {
        const response = await app.inject({
            method: 'GET',
            url: '/character-creation/careers/0',
        });
        expect(response.statusCode).toBe(400);
        expect(mockCareersService.getCareer).not.toHaveBeenCalled();
    });
});
