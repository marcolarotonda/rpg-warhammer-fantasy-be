import type { TypeBoxTypeProvider } from '@fastify/type-provider-typebox';
import type { FastifyInstance } from 'fastify';

import { getCareerSchema, getClassesSchema } from './schema/careers.schema.js';

const careersRoutes = async (app: FastifyInstance) => {
    const typedApp = app.withTypeProvider<TypeBoxTypeProvider>();

    typedApp.get(
        '/character-creation/classes',
        getClassesSchema,
        async (_req, res) => {
            const classes = await typedApp.careersService.getClasses();
            res.send(classes);
        },
    );

    typedApp.get(
        '/character-creation/careers/:id',
        getCareerSchema,
        async (req, res) => {
            const career = await typedApp.careersService.getCareer(
                req.params.id,
            );
            res.send(career);
        },
    );
};

export default careersRoutes;
