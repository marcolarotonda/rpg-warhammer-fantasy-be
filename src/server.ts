import build from '@/app.js';
import type {
    Config,
    Container,
    PublicKeyResponse,
    Services,
} from '@/types.js';
import 'dotenv/config';

import { type Db, createDb } from './db/db.js';
import { runMigrations } from './db/migrate.js';
import { createAbilitiesRepo } from './repository/abilities.repo.js';
import { createArmourRepo } from './repository/armour.repo.js';
import { createCareersRepo } from './repository/careers.repo.js';
import { createCharacterArmourRepo } from './repository/character-armour.repo.js';
import { createCharacterMiraclesRepo } from './repository/character-miracles.repo.js';
import { createCharacterSpellsRepo } from './repository/character-spells.repo.js';
import { createCharacterWeaponsRepo } from './repository/character-weapons.repo.js';
import { createCharactersRepo } from './repository/characters.repo.js';
import { createFaithRepo } from './repository/faith.repo.js';
import { createHealthRepo } from './repository/health.repo.js';
import { createInitiativeRepo } from './repository/initiative.repo.js';
import { createMagicRepo } from './repository/magic.repo.js';
import { createRaceRepo } from './repository/race.repo.js';
import { createRolesRepo } from './repository/roles.repo.js';
import { createTalentsRepo } from './repository/talents.repo.js';
import { createUserRolesRepo } from './repository/user-roles.repo.js';
import { createUsersRepo } from './repository/users.repo.js';
import { createWeaponsRepo } from './repository/weapons.repo.js';
import { createArmourService } from './service/armour.service.js';
import { createCharacterCreationService } from './service/character-creation.service.js';
import { createCharactersService } from './service/characters.service.js';
import { createFaithService } from './service/faith.service.js';
import { createHealthService } from './service/health.service.js';
import { createInitiativeEventsService } from './service/initiative-events.service.js';
import { createInitiativeService } from './service/initiative.service.js';
import { createMagicService } from './service/magic.service.js';
import { createUsersService } from './service/user.service.js';
import { createWeaponsService } from './service/weapons.service.js';
import { registerGracefulShutdown } from './shutdown.js';

const start = async () => {
    const config = readConfig();
    const container = await buildContainer(config);
    const app = build(container, {
        logger: {
            level: 'info',
            transport: {
                target: 'pino-pretty',
            },
        },
    });
    app.addHook('onClose', async () => {
        await container.dbContainer.pool.end();
    });
    try {
        // the schema changes ship with the code: apply the pending ones before serving
        await runMigrations(container.dbContainer.db);
        app.log.info('Database migrations applied');
        // HOST=0.0.0.0 in containers (compose.yaml); localhost otherwise, behind Nginx in production
        await app.listen({
            port: config.serverPort,
            host: process.env.HOST ?? 'localhost',
        });
    } catch (err) {
        app.log.error(err);
        process.exit(1);
    }
    registerGracefulShutdown(app);
};

await start();

function readConfig(): Config {
    const databaseUrl = process.env.DATABASE_URL;
    if (!databaseUrl) {
        throw new Error('DATABASE_URL missing');
    }
    const apiPrefix = process.env.API_PREFIX;
    if (!apiPrefix) {
        throw new Error('API_PREFIX missing');
    }
    const frontendUrl = process.env.FRONTEND_URL;
    if (!frontendUrl) {
        throw new Error('FRONTEND_URL missing');
    }
    const authServiceUrl = process.env.AUTH_SERVICE_URL;
    if (!authServiceUrl) {
        throw new Error('AUTH_SERVICE_URL missing');
    }
    const serverPortString = process.env.SERVER_PORT;
    let serverPort;
    if (
        !serverPortString ||
        !Number.isInteger(Number.parseInt(serverPortString))
    ) {
        serverPort = 3000;
    } else {
        serverPort = Number.parseInt(serverPortString);
    }
    return {
        databaseUrl,
        apiPrefix,
        frontendUrl,
        authServiceUrl,
        serverPort,
    };
}

async function buildContainer(config: Config): Promise<Container> {
    const jwtPublicKey = await getAuthPublicKey(config.authServiceUrl);
    const dbContainer = createDb(config.databaseUrl);
    const services = createServices(dbContainer.db);
    return {
        apiPrefix: config.apiPrefix,
        dbContainer: dbContainer,
        frontendUrl: config.frontendUrl,
        authServiceUrl: config.authServiceUrl,
        jwtPublicKey: jwtPublicKey,
        services: services,
    };
}

async function getAuthPublicKey(authServiceUrl: string): Promise<string> {
    const res = await fetch(`${authServiceUrl}/public-key`);
    if (!res.ok) {
        throw new Error(
            `Failed to fetch public key: ${res.status} ${res.statusText}`,
        );
    }
    const json = (await res.json()) as PublicKeyResponse;
    const jwtPublicKey = json.publicKey;
    return jwtPublicKey;
}

function createServices(db: Db): Services {
    const healthRepo = createHealthRepo(db);
    const healthService = createHealthService(healthRepo);
    const usersRepo = createUsersRepo(db);
    const rolesRepo = createRolesRepo(db);
    const userRolesRepo = createUserRolesRepo(db);
    const userService = createUsersService(
        usersRepo,
        rolesRepo,
        userRolesRepo,
        db,
    );

    const raceRepo = createRaceRepo(db);
    const careersRepo = createCareersRepo(db);
    const characterCreationService = createCharacterCreationService(
        raceRepo,
        careersRepo,
    );
    const charactersRepo = createCharactersRepo(db);
    const faithService = createFaithService(
        usersRepo,
        charactersRepo,
        createFaithRepo(db),
        createCharacterMiraclesRepo(db),
    );
    const magicService = createMagicService(
        usersRepo,
        charactersRepo,
        createMagicRepo(db),
        createCharacterSpellsRepo(db),
    );
    const charactersService = createCharactersService(
        usersRepo,
        charactersRepo,
        careersRepo,
        createAbilitiesRepo(db),
        createTalentsRepo(db),
        characterCreationService,
        faithService,
        magicService,
    );

    const initiativeEventsService = createInitiativeEventsService();
    const initiativeService = createInitiativeService(
        db,
        createInitiativeRepo(db),
        charactersRepo,
        initiativeEventsService,
    );
    const weaponsService = createWeaponsService(
        usersRepo,
        charactersRepo,
        createWeaponsRepo(db),
        createCharacterWeaponsRepo(db),
    );
    const armourService = createArmourService(
        usersRepo,
        charactersRepo,
        createArmourRepo(db),
        createCharacterArmourRepo(db),
    );
    return {
        healthService,
        userService,
        characterCreationService,
        charactersService,
        initiativeService,
        initiativeEventsService,
        weaponsService,
        armourService,
        faithService,
        magicService,
    };
}
