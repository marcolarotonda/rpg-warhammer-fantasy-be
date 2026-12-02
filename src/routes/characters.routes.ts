import type { TypeBoxTypeProvider } from '@fastify/type-provider-typebox';
import type { FastifyInstance } from 'fastify';

import {
    deleteCharacterAbilitySchema,
    deleteCharacterCareerSchema,
    deleteCharacterItemSchema,
    deleteCharacterSchema,
    deleteCharacterTalentSchema,
    getAvailableAbilitiesSchema,
    getAvailableTalentsSchema,
    getCharacterSchema,
    patchCharacterAbilitySchema,
    patchCharacterItemSchema,
    patchCharacterSchema,
    patchCharacterTalentSchema,
    patchCharacteristicSchema,
    postCharacterAbilitySchema,
    postCharacterItemSchema,
    postCharacterSchema,
    postCharacterTalentSchema,
    putCharacterCareerSchema,
} from './schema/characters.schema.js';

const charactersRoutes = async (app: FastifyInstance) => {
    const typedApp = app.withTypeProvider<TypeBoxTypeProvider>();

    typedApp.post('/characters', postCharacterSchema, async (req, res) => {
        const { userId } = req.user;
        await typedApp.charactersService.createCharacter(userId, req.body);
        res.code(201).send({ message: 'created' });
    });

    typedApp.get('/characters', getCharacterSchema, async (req, res) => {
        const { userId } = req.user;
        const character =
            await typedApp.charactersService.findActiveByUserId(userId);
        res.code(200).send(character);
    });

    typedApp.delete('/characters', deleteCharacterSchema, async (req, res) => {
        const { userId } = req.user;
        await typedApp.charactersService.deleteCharacter(userId);
        res.code(200).send({ message: 'deleted' });
    });

    typedApp.get(
        '/characters/abilities/available',
        getAvailableAbilitiesSchema,
        async (req, res) => {
            const { userId } = req.user;
            const abilities =
                await typedApp.charactersService.findAvailableAbilities(userId);
            res.code(200).send(abilities);
        },
    );

    typedApp.post(
        '/characters/abilities',
        postCharacterAbilitySchema,
        async (req, res) => {
            const { userId } = req.user;
            await typedApp.charactersService.addAbility(
                userId,
                req.body.specializationId,
            );
            res.code(201).send({ message: 'created' });
        },
    );

    typedApp.patch(
        '/characters/abilities/:specializationId',
        patchCharacterAbilitySchema,
        async (req, res) => {
            const { userId } = req.user;
            await typedApp.charactersService.updateAbilityAdvancement(
                userId,
                req.params.specializationId,
                req.body.advancement,
            );
            res.code(200).send({ message: 'updated' });
        },
    );

    typedApp.delete(
        '/characters/abilities/:specializationId',
        deleteCharacterAbilitySchema,
        async (req, res) => {
            const { userId } = req.user;
            await typedApp.charactersService.removeAbility(
                userId,
                req.params.specializationId,
            );
            res.code(200).send({ message: 'deleted' });
        },
    );

    typedApp.get(
        '/characters/talents/available',
        getAvailableTalentsSchema,
        async (req, res) => {
            const { userId } = req.user;
            const talents =
                await typedApp.charactersService.findAvailableTalents(userId);
            res.code(200).send(talents);
        },
    );

    typedApp.post(
        '/characters/talents',
        postCharacterTalentSchema,
        async (req, res) => {
            const { userId } = req.user;
            await typedApp.charactersService.addTalent(
                userId,
                req.body.specializationId,
            );
            res.code(201).send({ message: 'created' });
        },
    );

    typedApp.patch(
        '/characters/talents/:specializationId',
        patchCharacterTalentSchema,
        async (req, res) => {
            const { userId } = req.user;
            await typedApp.charactersService.updateTalentAdvancement(
                userId,
                req.params.specializationId,
                req.body.advancement,
            );
            res.code(200).send({ message: 'updated' });
        },
    );

    typedApp.delete(
        '/characters/talents/:specializationId',
        deleteCharacterTalentSchema,
        async (req, res) => {
            const { userId } = req.user;
            await typedApp.charactersService.removeTalent(
                userId,
                req.params.specializationId,
            );
            res.code(200).send({ message: 'deleted' });
        },
    );

    typedApp.post(
        '/characters/items',
        postCharacterItemSchema,
        async (req, res) => {
            const { userId } = req.user;
            const inserted = await typedApp.charactersService.addItem(
                userId,
                req.body,
            );
            res.code(201).send(inserted);
        },
    );

    typedApp.patch(
        '/characters/items/:itemId',
        patchCharacterItemSchema,
        async (req, res) => {
            const { userId } = req.user;
            await typedApp.charactersService.updateItem(
                userId,
                req.params.itemId,
                req.body,
            );
            res.code(200).send({ message: 'updated' });
        },
    );

    typedApp.delete(
        '/characters/items/:itemId',
        deleteCharacterItemSchema,
        async (req, res) => {
            const { userId } = req.user;
            await typedApp.charactersService.removeItem(
                userId,
                req.params.itemId,
            );
            res.code(200).send({ message: 'deleted' });
        },
    );

    typedApp.put(
        '/characters/career',
        putCharacterCareerSchema,
        async (req, res) => {
            const { userId } = req.user;
            await typedApp.charactersService.setCareer(userId, req.body);
            res.code(200).send({ message: 'updated' });
        },
    );

    typedApp.delete(
        '/characters/careers/:careerId',
        deleteCharacterCareerSchema,
        async (req, res) => {
            const { userId } = req.user;
            await typedApp.charactersService.removeCareer(
                userId,
                req.params.careerId,
            );
            res.code(200).send({ message: 'deleted' });
        },
    );

    typedApp.patch('/characters', patchCharacterSchema, async (req, res) => {
        const { userId } = req.user;
        await typedApp.charactersService.updateStats(userId, req.body);
        res.code(200).send({ message: 'updated' });
    });

    typedApp.patch(
        '/characters/characteristics/:characteristicId',
        patchCharacteristicSchema,
        async (req, res) => {
            const { userId } = req.user;
            await typedApp.charactersService.updateCharacteristic(
                userId,
                req.params.characteristicId,
                req.body,
            );
            res.code(200).send({ message: 'updated' });
        },
    );
};

export default charactersRoutes;
