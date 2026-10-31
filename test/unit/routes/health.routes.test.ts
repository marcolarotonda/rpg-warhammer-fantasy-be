import { ServiceUnavailableError } from '@/errors/health.errors.js';
import healthRoutes from '@/routes/health.routes.js';
import type { FastifyInstance } from 'fastify';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { initApp } from '../utils/unit.test.utils.js';

let app: FastifyInstance;

const mockHealthService = {
    live: vi.fn(),
    ready: vi.fn(),
};

beforeAll(async () => {
    app = initApp({ healthService: mockHealthService }, healthRoutes);
    await app.ready();
});

beforeEach(async () => {
    vi.clearAllMocks();
});

describe('live', () => {
    it('200', async () => {
        mockHealthService.live.mockReturnValue({ status: 'ok' });
        const response = await app.inject({
            method: 'GET',
            url: '/health/live',
        });
        expect(response.statusCode).toBe(200);
        expect(response.json()).toEqual({ status: 'ok' });
        expect(mockHealthService.live).toHaveBeenCalledOnce();
        expect(mockHealthService.ready).not.toHaveBeenCalled();
    });
});

describe('ready', () => {
    it('200', async () => {
        mockHealthService.ready.mockResolvedValue({ status: 'ok' });
        const response = await app.inject({
            method: 'GET',
            url: '/health/ready',
        });
        expect(response.statusCode).toBe(200);
        expect(response.json()).toEqual({ status: 'ok' });
        expect(mockHealthService.ready).toHaveBeenCalledOnce();
    });
    it('503 when database is unavailable', async () => {
        mockHealthService.ready.mockRejectedValue(
            new ServiceUnavailableError('database'),
        );
        const response = await app.inject({
            method: 'GET',
            url: '/health/ready',
        });
        expect(response.statusCode).toBe(503);
        expect(response.json()).toEqual({ message: 'database unavailable' });
        expect(mockHealthService.ready).toHaveBeenCalledOnce();
    });
    it('500 when server error', async () => {
        mockHealthService.ready.mockRejectedValue(new Error());
        const response = await app.inject({
            method: 'GET',
            url: '/health/ready',
        });
        expect(response.statusCode).toBe(500);
        expect(response.json()).toEqual({ message: 'Internal server error' });
        expect(mockHealthService.ready).toHaveBeenCalledOnce();
    });
});
