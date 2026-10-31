import type { Db } from '@/db/db.js';
import { sql } from 'drizzle-orm';

export function createHealthRepo(db: Db) {
    return {
        ping: async (): Promise<void> => {
            await db.execute(sql`select 1`);
        },
    };
}

export type HealthRepo = ReturnType<typeof createHealthRepo>;
