import type { Db } from '@/db/db.js';
import { characterSpells } from '@/db/index.js';
import { and, eq } from 'drizzle-orm';

/** The spells a character memorized. */
export function createCharacterSpellsRepo(db: Db) {
    return {
        /** ids of the spells the character memorized, of any lore */
        findSpellIds: async (characterId: number): Promise<number[]> => {
            const rows = await db.query.characterSpells.findMany({
                columns: { spellId: true },
                where: eq(characterSpells.characterId, characterId),
            });
            return rows.map((row) => row.spellId);
        },
        add: async (characterId: number, spellId: number): Promise<void> => {
            await db.insert(characterSpells).values({ characterId, spellId });
        },
        remove: async (characterId: number, spellId: number): Promise<void> => {
            await db
                .delete(characterSpells)
                .where(
                    and(
                        eq(characterSpells.characterId, characterId),
                        eq(characterSpells.spellId, spellId),
                    ),
                );
        },
    };
}

export type CharacterSpellsRepo = ReturnType<typeof createCharacterSpellsRepo>;
