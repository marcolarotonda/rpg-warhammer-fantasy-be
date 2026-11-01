import type { TypeBoxTypeProvider } from '@fastify/type-provider-typebox';
import type { FastifyInstance } from 'fastify';

import {
    getCreationCareerSchema,
    getCreationClassesSchema,
    getCreationRacesSchema,
} from './schema/character-creation.schema.js';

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

    typedApp.get(
        '/character-creation/classes',
        getCreationClassesSchema,
        async (_req, res) => {
            const classes =
                await typedApp.characterCreationService.getClasses();
            res.send(classes);
        },
    );

    typedApp.get(
        '/character-creation/careers/:id',
        getCreationCareerSchema,
        async (req, res) => {
            const career = await typedApp.characterCreationService.getCareer(
                req.params.id,
            );
            res.send(career);
        },
    );
};

export default characterCreationRoutes;
