// Prepares a development or demo database (`npm run db:init` in dev,
// `node dist/src/db/init.js` from the image in the demo bundle): applies the pending
// migrations (all of them on an empty database) and, with SEED_DEMO=true, fills an empty
// database with the invented demo data.
// Not run in production: there the server applies the migrations at startup.
import { createDb } from '@/db/db.js';
import { seedDemoData } from '@/db/demo/index.js';
import { runMigrations } from '@/db/migrate.js';
import 'dotenv/config';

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
        const wasEmpty = rows[0]!.n === 0;
        await runMigrations(db);
        console.log('Migrations applied');
        if (wasEmpty && process.env.SEED_DEMO === 'true') {
            await seedDemoData(db);
        }
    } finally {
        await pool.end();
    }
}

await init();
