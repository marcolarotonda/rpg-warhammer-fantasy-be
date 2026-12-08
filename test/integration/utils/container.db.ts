import { type Db, createDb } from '@/db/db.js';
import { runMigrations } from '@/db/migrate.js';
import {
    PostgreSqlContainer,
    StartedPostgreSqlContainer,
} from '@testcontainers/postgresql';
import type { Pool } from 'pg';

import { TEST_IMAGES } from '../images.js';
import getSql from './sql/get.sql.js';

export async function createPgContainer() {
    const container = await new PostgreSqlContainer(TEST_IMAGES.postgres)
        .withDatabase('warhammer')
        .withUsername('postgres')
        .withPassword('password')
        .withExposedPorts(5432)
        .start();

    const created = createDb(container.getConnectionUri());
    const db = created.db;
    const pool = created.pool;
    return { container, db, pool };
}

/** Creates the schema with the same migrations as development and production. */
export async function migrateTestSchema(db: Db) {
    await runMigrations(db);
}

export async function closePool(pool: Pool) {
    await pool.end();
}

export async function stopContainer(container: StartedPostgreSqlContainer) {
    await container.stop();
}

export async function truncateSchema(db: Db) {
    await db.execute(getSql.truncate);
}
