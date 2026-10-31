import { authenticate } from '@/hooks/auth.hooks.js';
import Fastify, { type FastifyInstance } from 'fastify';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

let app: FastifyInstance;

const jwtVerify = vi.fn();

beforeAll(async () => {
    app = Fastify();
    app.decorateRequest('jwtVerify', function () {
        return jwtVerify();
    });
    app.addHook('onRequest', authenticate);
    app.get('/public', { config: { public: true } }, async () => 'ok');
    app.get('/private', async () => 'ok');
    await app.ready();
});

beforeEach(async () => {
    vi.clearAllMocks();
});

describe('authenticate', () => {
    it('skips jwt verification on public routes', async () => {
        const response = await app.inject({ method: 'GET', url: '/public' });
        expect(response.statusCode).toBe(200);
        expect(jwtVerify).not.toHaveBeenCalled();
    });
    it('200 on private routes with valid token', async () => {
        jwtVerify.mockResolvedValue({});
        const response = await app.inject({ method: 'GET', url: '/private' });
        expect(response.statusCode).toBe(200);
        expect(jwtVerify).toHaveBeenCalledOnce();
    });
    it('401 on private routes with invalid token', async () => {
        jwtVerify.mockRejectedValue(new Error());
        const response = await app.inject({ method: 'GET', url: '/private' });
        expect(response.statusCode).toBe(401);
        expect(jwtVerify).toHaveBeenCalledOnce();
    });
});
