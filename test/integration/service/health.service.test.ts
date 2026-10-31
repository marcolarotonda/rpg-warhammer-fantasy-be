import type { Db } from '@/db/db.js';
import { createHealthRepo } from '@/repository/health.repo.js';
import {
    type HealthService,
    createHealthService,
} from '@/service/health.service.js';
import { StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import type { Pool } from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import {
    closePool,
    createPgContainer,
    stopContainer,
} from '../utils/container.db.js';

let container: StartedPostgreSqlContainer;
let db: Db;
let pool: Pool;
let healthService: HealthService;

beforeAll(async () => {
    const pg = await createPgContainer();
    container = pg.container;
    db = pg.db;
    pool = pg.pool;

    const healthRepo = createHealthRepo(db);
    healthService = createHealthService(healthRepo);
});

afterAll(async () => {
    await closePool(pool);
    await stopContainer(container);
});

describe('ready', () => {
    it('should return ok when database is reachable', async () => {
        const result = await healthService.ready();
        expect(result).toEqual({ status: 'ok' });
    });
});
