import type { TypeBoxTypeProvider } from '@fastify/type-provider-typebox';
import type { FastifyInstance } from 'fastify';

import {
    deleteCharacterArmourSchema,
    getArmourQualitiesSchema,
    getArmourSchema,
    patchCharacterArmourSchema,
    postCharacterArmourSchema,
    postCustomCharacterArmourSchema,
} from './schema/armour.schema.js';

const armourRoutes = async (app: FastifyInstance) => {
    const typedApp = app.withTypeProvider<TypeBoxTypeProvider>();

    /** the catalogue of the manual */
    typedApp.get('/armour', getArmourSchema, async (_req, res) => {
        res.code(200).send(await typedApp.armourService.findCatalogue());
    });

    /** the Qualities and Flaws armour can have */
    typedApp.get(
        '/armour/qualities',
        getArmourQualitiesSchema,
        async (_req, res) => {
            res.code(200).send(await typedApp.armourService.findQualities());
        },
    );

    typedApp.post(
        '/characters/armour',
        postCharacterArmourSchema,
        async (req, res) => {
            const { userId } = req.user;
            const inserted = await typedApp.armourService.addFromCatalogue(
                userId,
                req.body.armourId,
            );
            res.code(201).send(inserted);
        },
    );

    typedApp.post(
        '/characters/armour/custom',
        postCustomCharacterArmourSchema,
        async (req, res) => {
            const { userId } = req.user;
            const inserted = await typedApp.armourService.addCustom(
                userId,
                req.body,
            );
            res.code(201).send(inserted);
        },
    );

    typedApp.patch(
        '/characters/armour/:characterArmourId',
        patchCharacterArmourSchema,
        async (req, res) => {
            const { userId } = req.user;
            await typedApp.armourService.update(
                userId,
                req.params.characterArmourId,
                req.body,
            );
            res.code(200).send({ message: 'updated' });
        },
    );

    typedApp.delete(
        '/characters/armour/:characterArmourId',
        deleteCharacterArmourSchema,
        async (req, res) => {
            const { userId } = req.user;
            await typedApp.armourService.remove(
                userId,
                req.params.characterArmourId,
            );
            res.code(200).send({ message: 'deleted' });
        },
    );
};

export default armourRoutes;
