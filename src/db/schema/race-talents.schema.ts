import { relations } from 'drizzle-orm';
import { bigint, pgTable, unique } from 'drizzle-orm/pg-core';

import { races } from './races.schema.js';
import { talentSpecializations } from './talent-specializations.schema.js';

export const raceTalents = pgTable(
    'race_talents',
    {
        id: bigint({ mode: 'number' }).primaryKey().generatedAlwaysAsIdentity(),
        raceId: bigint('race_id', { mode: 'number' })
            .notNull()
            .references(() => races.id),
        specializationId: bigint('specialization_id', { mode: 'number' })
            .notNull()
            .references(() => talentSpecializations.id),
    },
    (table) => [
        unique('race_talents_unique').on(table.raceId, table.specializationId),
    ],
);

export const raceTalentsRelations = relations(raceTalents, ({ one }) => ({
    race: one(races, {
        fields: [raceTalents.raceId],
        references: [races.id],
    }),
    specialization: one(talentSpecializations, {
        fields: [raceTalents.specializationId],
        references: [talentSpecializations.id],
    }),
}));
