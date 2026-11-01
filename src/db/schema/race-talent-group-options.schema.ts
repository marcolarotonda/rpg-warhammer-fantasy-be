import { relations } from 'drizzle-orm';
import { bigint, pgTable, unique } from 'drizzle-orm/pg-core';

import { raceTalentGroups } from './race-talent-groups.schema.js';
import { talentSpecializations } from './talent-specializations.schema.js';

export const raceTalentGroupOptions = pgTable(
    'race_talent_group_options',
    {
        id: bigint({ mode: 'number' }).primaryKey().generatedAlwaysAsIdentity(),
        raceTalentGroupId: bigint('race_talent_group_id', { mode: 'number' })
            .notNull()
            .references(() => raceTalentGroups.id),
        specializationId: bigint('specialization_id', { mode: 'number' })
            .notNull()
            .references(() => talentSpecializations.id),
    },
    (table) => [
        unique('race_talent_group_options_unique').on(
            table.raceTalentGroupId,
            table.specializationId,
        ),
    ],
);

export const raceTalentGroupOptionsRelations = relations(
    raceTalentGroupOptions,
    ({ one }) => ({
        group: one(raceTalentGroups, {
            fields: [raceTalentGroupOptions.raceTalentGroupId],
            references: [raceTalentGroups.id],
        }),
        specialization: one(talentSpecializations, {
            fields: [raceTalentGroupOptions.specializationId],
            references: [talentSpecializations.id],
        }),
    }),
);
