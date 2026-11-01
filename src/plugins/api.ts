import userRoutes from '@/routes/users.routes.js';
import type { FastifyInstance } from 'fastify';
import fp from 'fastify-plugin';

export default fp(async (app: FastifyInstance) => {
    app.register(userRoutes);
});
