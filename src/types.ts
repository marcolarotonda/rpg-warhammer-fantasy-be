import type { DbContainer } from './db/db.js';
import type { ArmourService } from './service/armour.service.js';
import type { CharacterCreationService } from './service/character-creation.service.js';
import type { CharactersService } from './service/characters.service.js';
import type { FaithService } from './service/faith.service.js';
import type { HealthService } from './service/health.service.js';
import type { InitiativeEventsService } from './service/initiative-events.service.js';
import type { InitiativeService } from './service/initiative.service.js';
import type { MagicService } from './service/magic.service.js';
import type { UsersService } from './service/user.service.js';
import type { WeaponsService } from './service/weapons.service.js';

export type Config = {
    databaseUrl: string;
    apiPrefix: string;
    frontendUrl: string;
    authServiceUrl: string;
    serverPort: number;
};

export type Container = {
    apiPrefix: string;
    dbContainer: DbContainer;
    services: Services;
    frontendUrl: string;
    authServiceUrl: string;
    jwtPublicKey: string;
};

export type PublicKeyResponse = {
    publicKey: string;
};

export type Services = {
    healthService: HealthService;
    userService: UsersService;
    characterCreationService: CharacterCreationService;
    charactersService: CharactersService;
    initiativeService: InitiativeService;
    initiativeEventsService: InitiativeEventsService;
    weaponsService: WeaponsService;
    armourService: ArmourService;
    faithService: FaithService;
    magicService: MagicService;
};
