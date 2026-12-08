import { relations } from 'drizzle-orm';
import { bigint, pgTable, unique } from 'drizzle-orm/pg-core';

import { characters } from './characters.schema.js';
import { talentSpecializations } from './talent-specializations.schema.js';

export const characterTalents = pgTable(
    'character_talent',
    {
        id: bigint({ mode: 'number' }).primaryKey().generatedAlwaysAsIdentity(),
        characterId: bigint('character_id', { mode: 'number' })
            .notNull()
            .references(() => characters.id, { onDelete: 'cascade' }),
        /** how many times the talent has been taken */
        advancement: bigint({ mode: 'number' }).notNull().default(1),
        specializationId: bigint('specialization_id', { mode: 'number' })
            .notNull()
            .references(() => talentSpecializations.id),
    },
    (table) => [
        unique('character_talent_unique').on(
            table.characterId,
            table.specializationId,
        ),
    ],
);

export const characterTalentsRelations = relations(
    characterTalents,
    ({ one }) => ({
        character: one(characters, {
            fields: [characterTalents.characterId],
            references: [characters.id],
        }),
        specialization: one(talentSpecializations, {
            fields: [characterTalents.specializationId],
            references: [talentSpecializations.id],
        }),
    }),
);
