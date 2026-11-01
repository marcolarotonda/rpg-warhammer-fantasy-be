import { relations } from 'drizzle-orm';
import { bigint, pgTable, unique } from 'drizzle-orm/pg-core';

import { careers } from './careers.schema.js';
import { characteristics } from './characteristics.schema.js';

export const careerCharacteristics = pgTable(
    'career_characteristics',
    {
        id: bigint({ mode: 'number' }).primaryKey().generatedAlwaysAsIdentity(),
        careerId: bigint('career_id', { mode: 'number' })
            .notNull()
            .references(() => careers.id),
        characteristicId: bigint('characteristic_id', { mode: 'number' })
            .notNull()
            .references(() => characteristics.id),
        level: bigint({ mode: 'number' }).notNull(),
    },
    (table) => [
        unique('career_characteristics_unique').on(
            table.careerId,
            table.characteristicId,
        ),
    ],
);

export const careerCharacteristicsRelations = relations(
    careerCharacteristics,
    ({ one }) => ({
        career: one(careers, {
            fields: [careerCharacteristics.careerId],
            references: [careers.id],
        }),
        characteristic: one(characteristics, {
            fields: [careerCharacteristics.characteristicId],
            references: [characteristics.id],
        }),
    }),
);
