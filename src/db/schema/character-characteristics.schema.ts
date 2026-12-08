import { relations } from 'drizzle-orm';
import { bigint, pgTable, unique } from 'drizzle-orm/pg-core';

import { characteristics } from './characteristics.schema.js';
import { characters } from './characters.schema.js';

export const characterCharacteristics = pgTable(
    'character_characteristics',
    {
        id: bigint({ mode: 'number' }).primaryKey().generatedAlwaysAsIdentity(),
        characterId: bigint('character_id', { mode: 'number' })
            .notNull()
            .references(() => characters.id, { onDelete: 'cascade' }),
        characteristicId: bigint('characteristic_id', { mode: 'number' })
            .notNull()
            .references(() => characteristics.id),
        value: bigint({ mode: 'number' }).notNull(),
        advancement: bigint({ mode: 'number' }).notNull().default(0),
    },
    (table) => [
        unique('character_characteristics_unique').on(
            table.characterId,
            table.characteristicId,
        ),
    ],
);

export const characterCharacteristicsRelations = relations(
    characterCharacteristics,
    ({ one }) => ({
        character: one(characters, {
            fields: [characterCharacteristics.characterId],
            references: [characters.id],
        }),
        characteristic: one(characteristics, {
            fields: [characterCharacteristics.characteristicId],
            references: [characteristics.id],
        }),
    }),
);
