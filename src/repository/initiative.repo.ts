import type { Db } from '@/db/db.js';
import { type InitiativeItemInsert, initiativeItems } from '@/db/index.js';
import { asc, eq } from 'drizzle-orm';

export type InitiativeItemChanges = {
    combatant?: string;
    value?: number;
    order?: number;
};

export function createInitiativeRepo(db: Db) {
    return {
        /** Sorted by order. */
        findAll: async (tx: Db = db) => {
            return await tx.query.initiativeItems.findMany({
                orderBy: asc(initiativeItems.order),
            });
        },
        insert: async (items: InitiativeItemInsert[], tx: Db = db) => {
            if (items.length === 0) {
                return;
            }
            await tx.insert(initiativeItems).values(items);
        },
        deleteAll: async (tx: Db = db) => {
            await tx.delete(initiativeItems);
        },
        update: async (
            id: number,
            changes: InitiativeItemChanges,
            tx: Db = db,
        ) => {
            await tx
                .update(initiativeItems)
                .set(changes)
                .where(eq(initiativeItems.id, id));
        },
    };
}

export type InitiativeRepo = ReturnType<typeof createInitiativeRepo>;
