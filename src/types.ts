import type { DbContainer } from './db/db.js';
import type { CareersService } from './service/careers.service.js';
import type { CharacterCreationService } from './service/character-creation.service.js';
import type { HealthService } from './service/health.service.js';
import type { UsersService } from './service/user.service.js';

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
    careersService: CareersService;
};
