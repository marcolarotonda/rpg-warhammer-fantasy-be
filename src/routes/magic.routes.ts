import type { TypeBoxTypeProvider } from '@fastify/type-provider-typebox';
import type { FastifyInstance } from 'fastify';

import {
    deleteCharacterSpellSchema,
    getAvailableSpellsSchema,
    postCharacterSpellSchema,
} from './schema/magic.schema.js';

/** The spells of the active character; the memorized ones come with the sheet. */
const magicRoutes = async (app: FastifyInstance) => {
    const typedApp = app.withTypeProvider<TypeBoxTypeProvider>();

    typedApp.get(
        '/characters/spells/available',
        getAvailableSpellsSchema,
        async (req, res) => {
            const { userId } = req.user;
            res.code(200).send(
                await typedApp.magicService.findAvailableSpells(userId),
            );
        },
    );

    typedApp.post(
        '/characters/spells',
        postCharacterSpellSchema,
        async (req, res) => {
            const { userId } = req.user;
            await typedApp.magicService.addSpell(userId, req.body.spellId);
            res.code(201).send({ message: 'created' });
        },
    );

    typedApp.delete(
        '/characters/spells/:spellId',
        deleteCharacterSpellSchema,
        async (req, res) => {
            const { userId } = req.user;
            await typedApp.magicService.removeSpell(userId, req.params.spellId);
            res.code(200).send({ message: 'deleted' });
        },
    );
};

export default magicRoutes;
