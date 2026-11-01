import { relations } from 'drizzle-orm';
import { bigint, pgTable } from 'drizzle-orm/pg-core';

import { raceTalentGroupOptions } from './race-talent-group-options.schema.js';
import { races } from './races.schema.js';

export const raceTalentGroups = pgTable('race_talent_groups', {
    id: bigint({ mode: 'number' }).primaryKey().generatedAlwaysAsIdentity(),
    raceId: bigint('race_id', { mode: 'number' })
        .notNull()
        .references(() => races.id),
});

export const raceTalentGroupsRelations = relations(
    raceTalentGroups,
    ({ one, many }) => ({
        race: one(races, {
            fields: [raceTalentGroups.raceId],
            references: [races.id],
        }),
        options: many(raceTalentGroupOptions),
    }),
);
