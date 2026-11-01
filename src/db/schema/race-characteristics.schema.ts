import { relations } from 'drizzle-orm';
import { bigint, integer, pgTable, unique } from 'drizzle-orm/pg-core';

import { characteristics } from './characteristics.schema.js';
import { races } from './races.schema.js';

export const raceCharacteristics = pgTable(
    'race_characteristics',
    {
        id: bigint({ mode: 'number' }).primaryKey().generatedAlwaysAsIdentity(),
        raceId: bigint('race_id', { mode: 'number' })
            .notNull()
            .references(() => races.id),
        characteristicId: bigint('characteristic_id', { mode: 'number' })
            .notNull()
            .references(() => characteristics.id),
        modifier: integer().notNull(),
    },
    (table) => [
        unique('race_characteristics_unique').on(
            table.raceId,
            table.characteristicId,
        ),
    ],
);

export const raceCharacteristicsRelations = relations(
    raceCharacteristics,
    ({ one }) => ({
        race: one(races, {
            fields: [raceCharacteristics.raceId],
            references: [races.id],
        }),
        characteristic: one(characteristics, {
            fields: [raceCharacteristics.characteristicId],
            references: [characteristics.id],
        }),
    }),
);
