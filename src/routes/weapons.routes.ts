import type { TypeBoxTypeProvider } from '@fastify/type-provider-typebox';
import type { FastifyInstance } from 'fastify';

import {
    deleteCharacterWeaponSchema,
    getWeaponQualitiesSchema,
    getWeaponsSchema,
    patchCharacterWeaponSchema,
    postCharacterWeaponSchema,
    postCustomCharacterWeaponSchema,
} from './schema/weapons.schema.js';

const weaponsRoutes = async (app: FastifyInstance) => {
    const typedApp = app.withTypeProvider<TypeBoxTypeProvider>();

    /** the catalogue of the manual */
    typedApp.get('/weapons', getWeaponsSchema, async (_req, res) => {
        res.code(200).send(await typedApp.weaponsService.findCatalogue());
    });

    /** the Qualities and Flaws a weapon can have */
    typedApp.get(
        '/weapons/qualities',
        getWeaponQualitiesSchema,
        async (_req, res) => {
            res.code(200).send(await typedApp.weaponsService.findQualities());
        },
    );

    typedApp.post(
        '/characters/weapons',
        postCharacterWeaponSchema,
        async (req, res) => {
            const { userId } = req.user;
            const inserted = await typedApp.weaponsService.addFromCatalogue(
                userId,
                req.body.weaponId,
            );
            res.code(201).send(inserted);
        },
    );

    typedApp.post(
        '/characters/weapons/custom',
        postCustomCharacterWeaponSchema,
        async (req, res) => {
            const { userId } = req.user;
            const inserted = await typedApp.weaponsService.addCustom(
                userId,
                req.body,
            );
            res.code(201).send(inserted);
        },
    );

    typedApp.patch(
        '/characters/weapons/:characterWeaponId',
        patchCharacterWeaponSchema,
        async (req, res) => {
            const { userId } = req.user;
            await typedApp.weaponsService.update(
                userId,
                req.params.characterWeaponId,
                req.body,
            );
            res.code(200).send({ message: 'updated' });
        },
    );

    typedApp.delete(
        '/characters/weapons/:characterWeaponId',
        deleteCharacterWeaponSchema,
        async (req, res) => {
            const { userId } = req.user;
            await typedApp.weaponsService.remove(
                userId,
                req.params.characterWeaponId,
            );
            res.code(200).send({ message: 'deleted' });
        },
    );
};

export default weaponsRoutes;
