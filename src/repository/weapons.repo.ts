import type { Db } from '@/db/db.js';
import { itemQualities, weapons } from '@/db/index.js';
import { asc, eq, inArray } from 'drizzle-orm';

/** The weapons catalogue of the manual and the Qualities/Flaws they can have. */
export function createWeaponsRepo(db: Db) {
    return {
        findAll: async () => {
            return await db.query.weapons.findMany({
                // qualities in the order of the manual table
                with: {
                    qualities: {
                        with: { quality: true },
                        orderBy: (q, { asc: byAsc }) => byAsc(q.id),
                    },
                },
                orderBy: asc(weapons.name),
            });
        },
        findById: async (id: number) => {
            return await db.query.weapons.findFirst({
                where: eq(weapons.id, id),
                with: {
                    qualities: {
                        with: { quality: true },
                        orderBy: (q, { asc: byAsc }) => byAsc(q.id),
                    },
                },
            });
        },
        /** the Qualities and Flaws a weapon can have: the weapon ones and those of any item */
        findWeaponQualities: async () => {
            return await db.query.itemQualities.findMany({
                where: inArray(itemQualities.appliesTo, ['weapon', 'any']),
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

export type WeaponsRepo = ReturnType<typeof createWeaponsRepo>;
