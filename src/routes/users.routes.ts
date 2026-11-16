import type { TypeBoxTypeProvider } from '@fastify/type-provider-typebox';
import type { FastifyInstance } from 'fastify';

import { getUserSchema, postUserSchema } from './schema/users.schema.js';

const userRoutes = async (app: FastifyInstance) => {
    const typedApp = app.withTypeProvider<TypeBoxTypeProvider>();

    typedApp.get('/users', getUserSchema, async (req, res) => {
        const userId = req.user.userId;
        const user = await typedApp.usersService.getUser(userId);
        res.send(user);
    });

    typedApp.post('/users', postUserSchema, async (req, res) => {
        const userId = req.user.userId;
        await typedApp.usersService.createUser(userId, req.body.role);
        res.code(201).send({ message: 'created' });
    });
};

export default userRoutes;
