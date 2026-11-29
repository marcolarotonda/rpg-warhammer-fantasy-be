import type { Db } from '@/db/db.js';
import { characterMiracles } from '@/db/index.js';
import { and, eq } from 'drizzle-orm';

/** The miracles a character picked. */
export function createCharacterMiraclesRepo(db: Db) {
    const owned = (characterId: number, miracleId: number) =>
        and(
            eq(characterMiracles.characterId, characterId),
            eq(characterMiracles.miracleId, miracleId),
        );

    return {
        /** ids of the miracles the character picked, of any cult */
        findMiracleIds: async (characterId: number): Promise<number[]> => {
            const rows = await db.query.characterMiracles.findMany({
                columns: { miracleId: true },
                where: eq(characterMiracles.characterId, characterId),
            });
            return rows.map((row) => row.miracleId);
        },
        add: async (characterId: number, miracleId: number): Promise<void> => {
            await db
                .insert(characterMiracles)
                .values({ characterId, miracleId });
        },
        remove: async (
            characterId: number,
            miracleId: number,
        ): Promise<void> => {
            await db
                .delete(characterMiracles)
                .where(owned(characterId, miracleId));
        },
    };
}

export type CharacterMiraclesRepo = ReturnType<
    typeof createCharacterMiraclesRepo
>;
