import type { TypeBoxTypeProvider } from '@fastify/type-provider-typebox';
import type { FastifyInstance } from 'fastify';

import { getLiveSchema, getReadySchema } from './schema/health.schema.js';

const healthRoutes = async (app: FastifyInstance) => {
    const typedApp = app.withTypeProvider<TypeBoxTypeProvider>();

    typedApp.get('/health/live', getLiveSchema, async (_req, res) => {
        const health = typedApp.healthService.live();
        res.send(health);
    });

    typedApp.get('/health/ready', getReadySchema, async (_req, res) => {
        const health = await typedApp.healthService.ready();
        res.send(health);
    });
};

export default healthRoutes;
