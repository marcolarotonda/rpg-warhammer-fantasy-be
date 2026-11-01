import { relations } from 'drizzle-orm';
import { bigint, pgTable, unique } from 'drizzle-orm/pg-core';

import { races } from './races.schema.js';

export const raceRandomTalents = pgTable(
    'race_random_talents',
    {
        id: bigint({ mode: 'number' }).primaryKey().generatedAlwaysAsIdentity(),
        raceId: bigint('race_id', { mode: 'number' })
            .notNull()
            .references(() => races.id),
        count: bigint({ mode: 'number' }).notNull(),
    },
    (table) => [unique('race_random_talents_unique').on(table.raceId)],
);

export const raceRandomTalentsRelations = relations(
    raceRandomTalents,
    ({ one }) => ({
        race: one(races, {
            fields: [raceRandomTalents.raceId],
            references: [races.id],
        }),
    }),
);
