import { type Db, createDb } from '@/db/db.js';
import { schema } from '@/db/schema.js';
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

/**
 * The real database is managed outside this repo (no migrations here), so
 * tests create the tables from the Drizzle schema.
 */
export async function pushTestSchema(db: Db) {
    const { pushSchema } = await import('drizzle-kit/api');
    // pushSchema is typed against a schema-less PgDatabase
    const result = await pushSchema(
        schema,
        db as unknown as Parameters<typeof pushSchema>[1],
    );
    await result.apply();
}

export async function closePool(pool: Pool) {
    await pool.end();
}

export async function stopContainer(container: StartedPostgreSqlContainer) {
    await container.stop();
}

export async function initSchema(db: Db) {
    await db.execute(getSql.schema);
}

export async function truncateSchema(db: Db) {
    await db.execute(getSql.truncate);
}
