// Prepares a development database (Docker image, rpg-platform's setup.sh):
// applies the schema if the database has no tables. Not meant for production.
import 'dotenv/config';
import { execFileSync } from 'node:child_process';
import { Pool } from 'pg';

async function hasTables(pool: Pool): Promise<boolean> {
    const { rows } = await pool.query<{ n: number }>(
        "SELECT count(*)::int AS n FROM information_schema.tables WHERE table_schema = 'public'",
    );
    return rows[0]!.n > 0;
}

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
    const pool = new Pool({ connectionString: databaseUrl });
    try {
        if (await hasTables(pool)) {
            return;
        }
        pushSchema(databaseUrl);
        console.log('Empty database: schema applied');
    } finally {
        await pool.end();
    }
}

await init();
