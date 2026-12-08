import { relations } from 'drizzle-orm';
import { bigint, pgTable, unique } from 'drizzle-orm/pg-core';

import { characters } from './characters.schema.js';
import { spells } from './spells.schema.js';

/** The spells a character memorized: shown only while it has the talent giving access to them. */
export const characterSpells = pgTable(
    'character_spells',
    {
        id: bigint({ mode: 'number' }).primaryKey().generatedAlwaysAsIdentity(),
        characterId: bigint('character_id', { mode: 'number' })
            .notNull()
            .references(() => characters.id, { onDelete: 'cascade' }),
        spellId: bigint('spell_id', { mode: 'number' })
            .notNull()
            .references(() => spells.id),
    },
    (table) => [
        unique('character_spells_unique').on(table.characterId, table.spellId),
    ],
);

export const characterSpellsRelations = relations(
    characterSpells,
    ({ one }) => ({
        character: one(characters, {
            fields: [characterSpells.characterId],
            references: [characters.id],
        }),
        spell: one(spells, {
            fields: [characterSpells.spellId],
            references: [spells.id],
        }),
    }),
);
