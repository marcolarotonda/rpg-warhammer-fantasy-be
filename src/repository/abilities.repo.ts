import type { Db } from '@/db/db.js';
import { abilitySpecializations } from '@/db/index.js';
import { isNull } from 'drizzle-orm';

export function createAbilitiesRepo(db: Db) {
    return {
        /**
         * The generic specialization (name null) of every ability: one row
         * per ability, used to list the abilities the character has not taken.
         */
        findAllGeneric: async () => {
            return await db.query.abilitySpecializations.findMany({
                where: isNull(abilitySpecializations.name),
                with: {
                    ability: {
                        with: {
                            characteristic: {
                                columns: { id: true, name: true },
                            },
                        },
                    },
                },
            });
        },
    };
}

export type AbilitiesRepo = ReturnType<typeof createAbilitiesRepo>;
export type GenericAbility = Awaited<
    ReturnType<AbilitiesRepo['findAllGeneric']>
>[number];
