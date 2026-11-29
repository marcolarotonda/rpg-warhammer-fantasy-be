import type { Services } from '@/types.js';
import type { FastifyInstance } from 'fastify';
import fp from 'fastify-plugin';

export default fp(async (app: FastifyInstance, services: Services) => {
    app.decorate('healthService', services.healthService);
    app.decorate('usersService', services.userService);
    app.decorate('characterCreationService', services.characterCreationService);
    app.decorate('charactersService', services.charactersService);
    app.decorate('initiativeService', services.initiativeService);
    app.decorate('initiativeEventsService', services.initiativeEventsService);
    app.decorate('weaponsService', services.weaponsService);
    app.decorate('armourService', services.armourService);
    app.decorate('faithService', services.faithService);
    app.decorate('magicService', services.magicService);
});
