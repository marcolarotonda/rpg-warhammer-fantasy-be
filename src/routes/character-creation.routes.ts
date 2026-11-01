import type { TypeBoxTypeProvider } from '@fastify/type-provider-typebox';
import type { FastifyInstance } from 'fastify';

import { getCreationRacesSchema } from './schema/character-creation.schema.js';

const characterCreationRoutes = async (app: FastifyInstance) => {
    const typedApp = app.withTypeProvider<TypeBoxTypeProvider>();

    typedApp.get(
        '/character-creation/races',
        getCreationRacesSchema,
        async (_req, res) => {
            const races = await typedApp.characterCreationService.getRaces();
            res.send(races);
        },
    );
};

export default characterCreationRoutes;
