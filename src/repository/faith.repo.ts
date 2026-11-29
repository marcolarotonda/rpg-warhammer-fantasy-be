import type { Db } from '@/db/db.js';
import { cultBlessings, cults, miracles } from '@/db/index.js';
import { asc, eq, inArray, or } from 'drizzle-orm';

/** The cults of the manual, their blessings and miracles: read only, loaded by SQL. */
export function createFaithRepo(db: Db) {
    return {
        /**
         * The cults whose Benedizione or Invocazione specialization is among
         * the given ones (the talents of a character), by name.
         */
        findCultsBySpecializations: async (specializationIds: number[]) => {
            if (specializationIds.length === 0) return [];
            return await db.query.cults.findMany({
                where: or(
                    inArray(cults.blessingSpecializationId, specializationIds),
                    inArray(
                        cults.invocationSpecializationId,
                        specializationIds,
                    ),
                ),
                orderBy: asc(cults.name),
            });
        },
        /** the blessings of a cult, by name */
        findBlessings: async (cultId: number) => {
            const rows = await db.query.cultBlessings.findMany({
                where: eq(cultBlessings.cultId, cultId),
                with: { blessing: true },
            });
            return rows
                .map((row) => row.blessing)
                .sort((a, b) => a.name.localeCompare(b.name));
        },
        /** the miracles of a cult, by name */
        findMiracles: async (cultId: number) => {
            return await db.query.miracles.findMany({
                where: eq(miracles.cultId, cultId),
                orderBy: asc(miracles.name),
            });
        },
        findMiracle: async (id: number) => {
            return await db.query.miracles.findFirst({
                where: eq(miracles.id, id),
            });
        },
    };
}

export type FaithRepo = ReturnType<typeof createFaithRepo>;
