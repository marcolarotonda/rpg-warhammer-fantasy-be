import type { TypeBoxTypeProvider } from '@fastify/type-provider-typebox';
import type { FastifyInstance } from 'fastify';

import {
    deleteCharacterMiracleSchema,
    getAvailableMiraclesSchema,
    postCharacterMiracleSchema,
} from './schema/faith.schema.js';

/** The miracles of the active character; its blessings come with the sheet. */
const faithRoutes = async (app: FastifyInstance) => {
    const typedApp = app.withTypeProvider<TypeBoxTypeProvider>();

    typedApp.get(
        '/characters/miracles/available',
        getAvailableMiraclesSchema,
        async (req, res) => {
            const { userId } = req.user;
            res.code(200).send(
                await typedApp.faithService.findAvailableMiracles(userId),
            );
        },
    );

    typedApp.post(
        '/characters/miracles',
        postCharacterMiracleSchema,
        async (req, res) => {
            const { userId } = req.user;
            await typedApp.faithService.addMiracle(userId, req.body.miracleId);
            res.code(201).send({ message: 'created' });
        },
    );

    typedApp.delete(
        '/characters/miracles/:miracleId',
        deleteCharacterMiracleSchema,
        async (req, res) => {
            const { userId } = req.user;
            await typedApp.faithService.removeMiracle(
                userId,
                req.params.miracleId,
            );
            res.code(200).send({ message: 'deleted' });
        },
    );
};

export default faithRoutes;
