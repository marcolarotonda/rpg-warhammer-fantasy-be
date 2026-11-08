import type { Db } from '@/db/db.js';
import { abilitySpecializations } from '@/db/index.js';
import { eq, isNull } from 'drizzle-orm';

const withAbility = {
    ability: {
        with: {
            characteristic: {
                columns: { id: true, name: true },
            },
        },
    },
} as const;

export function createAbilitiesRepo(db: Db) {
    return {
        /**
         * The generic specialization (name null) of every ability: one row
         * per ability, used to list the abilities the character has not taken.
         */
        findAllGeneric: async () => {
            return await db.query.abilitySpecializations.findMany({
                where: isNull(abilitySpecializations.name),
                with: withAbility,
            });
        },
        /** Every specialization of every ability, generic ones included. */
        findAllSpecializations: async () => {
            return await db.query.abilitySpecializations.findMany({
                with: withAbility,
            });
        },
        findSpecialization: async (id: number) => {
            return await db.query.abilitySpecializations.findFirst({
                where: eq(abilitySpecializations.id, id),
                with: withAbility,
            });
        },
    };
}

export type AbilitiesRepo = ReturnType<typeof createAbilitiesRepo>;
export type GenericAbility = Awaited<
    ReturnType<AbilitiesRepo['findAllGeneric']>
>[number];
