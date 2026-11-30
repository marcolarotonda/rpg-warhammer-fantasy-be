// Prepares a development database:
// applies the schema if the database has no tables and, with SEED_DEMO=true, fills it
// with the demo data. Not meant for production.
import { createDb } from '@/db/db.js';
import { seedDemoData } from '@/db/demo/index.js';
import 'dotenv/config';
import { execFileSync } from 'node:child_process';

function pushSchema(databaseUrl: string) {
    try {
        // --force: the database is empty, there is no data to lose
        execFileSync(
            'npx',
            [
                'drizzle-kit',
                'push',
                '--force',
                '--dialect=postgresql',
                '--schema=./src/db/schema',
                `--url=${databaseUrl}`,
            ],
            { stdio: 'pipe' },
        );
    } catch (err) {
        const { stdout, stderr } = err as { stdout?: Buffer; stderr?: Buffer };
        console.error(stdout?.toString(), stderr?.toString());
        throw err;
    }
}

async function init() {
    const databaseUrl = process.env.DATABASE_URL;
    if (!databaseUrl) {
        throw new Error('DATABASE_URL missing');
    }
    const { db, pool } = createDb(databaseUrl);
    try {
        const { rows } = await pool.query<{ n: number }>(
            "SELECT count(*)::int AS n FROM information_schema.tables WHERE table_schema = 'public'",
        );
        if (rows[0]!.n > 0) {
            return;
        }
        pushSchema(databaseUrl);
        console.log('Empty database: schema applied');
        if (process.env.SEED_DEMO === 'true') {
            await seedDemoData(db);
        }
    } finally {
        await pool.end();
    }
}

await init();
