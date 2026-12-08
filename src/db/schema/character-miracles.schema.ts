import { relations } from 'drizzle-orm';
import { bigint, pgTable, unique } from 'drizzle-orm/pg-core';

import { characters } from './characters.schema.js';
import { miracles } from './miracles.schema.js';

/** The miracles a character picked: shown only while it has Invocazione of their cult. */
export const characterMiracles = pgTable(
    'character_miracles',
    {
        id: bigint({ mode: 'number' }).primaryKey().generatedAlwaysAsIdentity(),
        characterId: bigint('character_id', { mode: 'number' })
            .notNull()
            .references(() => characters.id, { onDelete: 'cascade' }),
        miracleId: bigint('miracle_id', { mode: 'number' })
            .notNull()
            .references(() => miracles.id),
    },
    (table) => [
        unique('character_miracles_unique').on(
            table.characterId,
            table.miracleId,
        ),
    ],
);

export const characterMiraclesRelations = relations(
    characterMiracles,
    ({ one }) => ({
        character: one(characters, {
            fields: [characterMiracles.characterId],
            references: [characters.id],
        }),
        miracle: one(miracles, {
            fields: [characterMiracles.miracleId],
            references: [miracles.id],
        }),
    }),
);
