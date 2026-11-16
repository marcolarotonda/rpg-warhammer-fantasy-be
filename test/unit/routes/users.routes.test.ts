import {
    UserAlreadyRegisteredError,
    UserInsertError,
    UserNotFoundError,
} from '@/errors/users.errors.js';
import userRoutes from '@/routes/users.routes.js';
import type { FastifyInstance } from 'fastify';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { initApp } from '../utils/unit.test.utils.js';

let app: FastifyInstance;

const mockUserService = {
    getUser: vi.fn(),
    createUser: vi.fn(),
};

beforeAll(async () => {
    app = initApp({ userService: mockUserService }, userRoutes, {
        userId: 'userId',
        email: 'test@email.com',
        roles: ['user'],
    });
    await app.ready();
});

beforeEach(async () => {
    vi.clearAllMocks();
});

describe('get users', () => {
    it('200', async () => {
        mockUserService.getUser.mockResolvedValue({
            id: 1,
            userId: 'userId',
            roles: ['player'],
        });
        const response = await app.inject({
            method: 'GET',
            url: '/users',
        });
        expect(response.statusCode).toBe(200);
        expect(response.json()).toEqual({
            id: 1,
            userId: 'userId',
            roles: ['player'],
        });
        expect(mockUserService.getUser).toHaveBeenCalledOnce();
    });
    it('404 when user not found', async () => {
        mockUserService.getUser.mockRejectedValue(
            new UserNotFoundError('userId'),
        );
        const response = await app.inject({
            method: 'GET',
            url: '/users',
        });
        expect(response.statusCode).toBe(404);
        expect(response.json()).toEqual({ message: 'user userId not found' });
        expect(mockUserService.getUser).toHaveBeenCalledOnce();
    });
});

describe('post users', () => {
    it.each(['player', 'master'])('201 with role %s', async (role) => {
        const response = await app.inject({
            method: 'POST',
            url: '/users',
            payload: { role },
        });
        expect(response.statusCode).toBe(201);
        expect(response.json()).toEqual({ message: 'created' });
        expect(mockUserService.createUser).toHaveBeenCalledExactlyOnceWith(
            'userId',
            role,
        );
    });
    it('400 without a role', async () => {
        const response = await app.inject({
            method: 'POST',
            url: '/users',
            payload: {},
        });
        expect(response.statusCode).toBe(400);
        expect(mockUserService.createUser).not.toHaveBeenCalled();
    });
    it('400 with an unknown role', async () => {
        const response = await app.inject({
            method: 'POST',
            url: '/users',
            payload: { role: 'admin' },
        });
        expect(response.statusCode).toBe(400);
        expect(mockUserService.createUser).not.toHaveBeenCalled();
    });
    it('409 when user already exists', async () => {
        mockUserService.createUser.mockRejectedValue(
            new UserAlreadyRegisteredError('userId'),
        );
        const response = await app.inject({
            method: 'POST',
            url: '/users',
            payload: { role: 'player' },
        });
        expect(response.statusCode).toBe(409);
        expect(response.json()).toEqual({
            message: 'user userId already registered',
        });
        expect(mockUserService.createUser).toHaveBeenCalledOnce();
    });
    it('500 when server error', async () => {
        mockUserService.createUser.mockRejectedValue(
            new UserInsertError('userId'),
        );
        const response = await app.inject({
            method: 'POST',
            url: '/users',
            payload: { role: 'player' },
        });
        expect(response.statusCode).toBe(500);
        expect(response.json()).toEqual({
            message: 'error while inserting user userId',
        });
        expect(mockUserService.createUser).toHaveBeenCalledOnce();
    });
});
