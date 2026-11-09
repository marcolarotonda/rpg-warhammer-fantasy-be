import type { Db } from '@/db/db.js';
import { talentSpecializations } from '@/db/index.js';
import { eq } from 'drizzle-orm';

const withTalent = {
    talent: {
        with: {
            maxCharacteristic: {
                columns: { id: true, name: true },
            },
        },
    },
} as const;

export function createTalentsRepo(db: Db) {
    return {
        /** Every specialization of every talent, generic ones included. */
        findAllSpecializations: async () => {
            return await db.query.talentSpecializations.findMany({
                with: withTalent,
            });
        },
        findSpecialization: async (id: number) => {
            return await db.query.talentSpecializations.findFirst({
                where: eq(talentSpecializations.id, id),
                with: withTalent,
            });
        },
    };
}

export type TalentsRepo = ReturnType<typeof createTalentsRepo>;
