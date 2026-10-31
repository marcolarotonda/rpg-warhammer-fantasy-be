import errorHandler from '@/plugins/error-handler.js';
import services from '@/plugins/services.js';
import type { Services } from '@/types.js';
import type { JwtUser } from '@/types/fastify-jwt.js';
import Fastify, { type FastifyPluginAsync } from 'fastify';

export function initApp(
    service: Partial<Services>,
    route: FastifyPluginAsync,
    user: JwtUser = {
        userId: 'userId',
        email: 'test@email.com',
        roles: ['user'],
    },
) {
    const app = Fastify();
    app.decorateRequest('user', {
        getter() {
            return user;
        },
    });
    app.register(services, service as Services);
    app.register(errorHandler);
    app.register(route);
    return app;
}
