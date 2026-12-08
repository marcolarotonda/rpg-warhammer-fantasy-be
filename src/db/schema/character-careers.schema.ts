import { relations } from 'drizzle-orm';
import { bigint, pgTable, unique } from 'drizzle-orm/pg-core';

import { careers } from './careers.schema.js';
import { characters } from './characters.schema.js';

export const characterCareers = pgTable(
    'character_career',
    {
        id: bigint({ mode: 'number' }).primaryKey().generatedAlwaysAsIdentity(),
        characterId: bigint('character_id', { mode: 'number' })
            .notNull()
            .references(() => characters.id, { onDelete: 'cascade' }),
        careerId: bigint('career_id', { mode: 'number' })
            .notNull()
            .references(() => careers.id),
        level: bigint({ mode: 'number' }).notNull().default(1),
        order: bigint({ mode: 'number' }).notNull(),
    },
    (table) => [
        unique('character_career_unique').on(table.characterId, table.careerId),
    ],
);

export const characterCareersRelations = relations(
    characterCareers,
    ({ one }) => ({
        character: one(characters, {
            fields: [characterCareers.characterId],
            references: [characters.id],
        }),
        career: one(careers, {
            fields: [characterCareers.careerId],
            references: [careers.id],
        }),
    }),
);
