import type { Db } from '@/db/db.js';
import { armour, itemQualities } from '@/db/index.js';
import { asc, eq, inArray } from 'drizzle-orm';

/** The armour catalogue of the manual and the Qualities/Flaws armour can have. */
export function createArmourRepo(db: Db) {
    return {
        findAll: async () => {
            return await db.query.armour.findMany({
                // qualities in the order of the manual table
                with: {
                    qualities: {
                        with: { quality: true },
                        orderBy: (q, { asc: byAsc }) => byAsc(q.id),
                    },
                },
                orderBy: asc(armour.name),
            });
        },
        findById: async (id: number) => {
            return await db.query.armour.findFirst({
                where: eq(armour.id, id),
                with: {
                    qualities: {
                        with: { quality: true },
                        orderBy: (q, { asc: byAsc }) => byAsc(q.id),
                    },
                },
            });
        },
        /** the Qualities and Flaws armour can have: the armour ones and those of any item */
        findArmourQualities: async () => {
            return await db.query.itemQualities.findMany({
                where: inArray(itemQualities.appliesTo, ['armour', 'any']),
                orderBy: asc(itemQualities.name),
            });
        },
        findQualitiesByIds: async (ids: number[]) => {
            if (ids.length === 0) return [];
            return await db.query.itemQualities.findMany({
                where: inArray(itemQualities.id, ids),
            });
        },
    };
}

export type ArmourRepo = ReturnType<typeof createArmourRepo>;
