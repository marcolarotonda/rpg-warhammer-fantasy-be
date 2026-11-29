import type { Db } from '@/db/db.js';
import { lores, spells, talentSpecializations, talents } from '@/db/index.js';
import { and, asc, eq, inArray, isNull, or } from 'drizzle-orm';

/** The talent giving the petty spells: it has no specialization. */
export const PETTY_MAGIC_TALENT = 'Magia Minore';

/** The lores of the manual and their spells: read only, loaded by SQL. */
export function createMagicRepo(db: Db) {
    return {
        /** the id of the specialization of Magia Minore */
        findPettyMagicSpecializationId: async (): Promise<
            number | undefined
        > => {
            const [row] = await db
                .select({ id: talentSpecializations.id })
                .from(talentSpecializations)
                .innerJoin(
                    talents,
                    eq(talents.id, talentSpecializations.talentId),
                )
                .where(
                    and(
                        eq(talents.name, PETTY_MAGIC_TALENT),
                        isNull(talentSpecializations.name),
                    ),
                );
            return row?.id;
        },
        /** The lores of the given talent specializations (the character's), by name. */
        findLoresBySpecializations: async (specializationIds: number[]) => {
            if (specializationIds.length === 0) return [];
            return await db.query.lores.findMany({
                where: inArray(lores.specializationId, specializationIds),
                with: { wind: { columns: { id: true, name: true } } },
                orderBy: asc(lores.name),
            });
        },
        /**
         * The spells a character can learn: the petty ones (with Magia
         * Minore), the arcane ones and those of its lores (with any lore).
         */
        findAccessibleSpells: async ({
            petty,
            loreIds,
        }: {
            petty: boolean;
            loreIds: number[];
        }) => {
            const conditions = [
                ...(petty ? [eq(spells.kind, 'minor')] : []),
                ...(loreIds.length > 0
                    ? [
                          eq(spells.kind, 'arcane'),
                          inArray(spells.loreId, loreIds),
                      ]
                    : []),
            ];
            if (conditions.length === 0) return [];
            return await db.query.spells.findMany({
                where: or(...conditions),
                orderBy: asc(spells.name),
            });
        },
        findSpell: async (id: number) => {
            return await db.query.spells.findFirst({
                where: eq(spells.id, id),
            });
        },
    };
}

export type MagicRepo = ReturnType<typeof createMagicRepo>;
