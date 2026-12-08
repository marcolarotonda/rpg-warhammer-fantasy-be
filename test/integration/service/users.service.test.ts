import type { Db } from '@/db/db.js';
import { users } from '@/db/index.js';
import {
    UserAlreadyRegisteredError,
    UserNotFoundError,
} from '@/errors/users.errors.js';
import { type RolesRepo, createRolesRepo } from '@/repository/roles.repo.js';
import {
    type UserRolesRepo,
    createUserRolesRepo,
} from '@/repository/user-roles.repo.js';
import { type UsersRepo, createUsersRepo } from '@/repository/users.repo.js';
import {
    type UsersService,
    createUsersService,
} from '@/service/user.service.js';
import type { StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import { randomUUID } from 'node:crypto';
import type { Pool } from 'pg';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';

import {
    closePool,
    createPgContainer,
    migrateTestSchema,
    stopContainer,
    truncateSchema,
} from '../utils/container.db.js';

let container: StartedPostgreSqlContainer;
let db: Db;
let pool: Pool;
let rolesRepo: RolesRepo;
let userRolesRepo: UserRolesRepo;
let usersRepo: UsersRepo;
let usersService: UsersService;

beforeAll(async () => {
    const pg = await createPgContainer();
    container = pg.container;
    db = pg.db;
    pool = pg.pool;

    await migrateTestSchema(db);

    usersRepo = createUsersRepo(db);
    rolesRepo = createRolesRepo(db);
    userRolesRepo = createUserRolesRepo(db);
    usersService = createUsersService(usersRepo, rolesRepo, userRolesRepo, db);
});

afterAll(async () => {
    await closePool(pool);
    await stopContainer(container);
});

afterEach(async () => {
    await truncateSchema(db);
});

describe('getUser', () => {
    it('throw UserNotFoundError', async () => {
        await expect(usersService.getUser(randomUUID())).rejects.toThrow(
            UserNotFoundError,
        );
    });
    it('return user after insert', async () => {
        const uuid = randomUUID();
        await db.insert(users).values({
            userId: uuid,
        });

        const user = await usersService.getUser(uuid);
        expect(user.userId).toBe(uuid);
    });
});
describe('createUser', () => {
    it('throw UserAlreadyRegisteredError', async () => {
        const uuid = randomUUID();
        await db.insert(users).values({
            userId: uuid,
        });

        await expect(usersService.createUser(uuid, 'player')).rejects.toThrow(
            UserAlreadyRegisteredError,
        );
    });
    it('successful', async () => {
        const uuid = randomUUID();
        await usersService.createUser(uuid, 'player');
        const user = await usersService.getUser(uuid);
        expect(user.userId).toBe(uuid);
    });
    it('inserts the player role when it does not exist yet', async () => {
        const uuid = randomUUID();

        const rolesBefore = await db.query.roles.findMany({
            where: (roles, { eq }) => eq(roles.name, 'player'),
        });
        expect(rolesBefore).toHaveLength(0);

        await usersService.createUser(uuid, 'player');

        const rolesAfter = await db.query.roles.findMany({
            where: (roles, { eq }) => eq(roles.name, 'player'),
        });
        expect(rolesAfter).toHaveLength(1);

        const user = await usersService.getUser(uuid);
        expect(user.roles).toContain('player');
    });
    it('reuses an existing player role instead of inserting a duplicate', async () => {
        const existingRole = await rolesRepo.insertRole('player');
        const uuid = randomUUID();

        await usersService.createUser(uuid, 'player');

        const playerRoles = await db.query.roles.findMany({
            where: (roles, { eq }) => eq(roles.name, 'player'),
        });
        expect(playerRoles).toHaveLength(1);
        expect(playerRoles[0]?.id).toBe(existingRole.id);
    });
    it('assigns the master role, creating it when it does not exist yet', async () => {
        const uuid = randomUUID();

        await usersService.createUser(uuid, 'master');

        const user = await usersService.getUser(uuid);
        expect(user.roles).toEqual(['master']);
        const masterRoles = await db.query.roles.findMany({
            where: (roles, { eq }) => eq(roles.name, 'master'),
        });
        expect(masterRoles).toHaveLength(1);
    });
});
