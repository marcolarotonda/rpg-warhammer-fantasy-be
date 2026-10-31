import jwt from '@fastify/jwt';
import type { FastifyInstance } from 'fastify';
import fp from 'fastify-plugin';

export default fp(async (app: FastifyInstance, opts: { publicKey: string }) => {
    app.register(jwt, {
        secret: {
            public: opts.publicKey,
        },
        verify: {
            algorithms: ['RS256'],
        },
    });
});
