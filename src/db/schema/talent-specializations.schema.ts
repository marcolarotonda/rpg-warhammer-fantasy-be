import { relations } from 'drizzle-orm';
import { bigint, pgTable, unique, varchar } from 'drizzle-orm/pg-core';

import { talents } from './talents.schema.js';

export const talentSpecializations = pgTable(
    'talent_specializations',
    {
        id: bigint({ mode: 'number' }).primaryKey().generatedAlwaysAsIdentity(),
        talentId: bigint('talent_id', { mode: 'number' })
            .notNull()
            .references(() => talents.id),
        name: varchar({ length: 64 }),
    },
    (table) => [
        unique('talent_specializations_unique')
            .on(table.talentId, table.name)
            .nullsNotDistinct(),
    ],
);

export const talentSpecializationsRelations = relations(
    talentSpecializations,
    ({ one }) => ({
        talent: one(talents, {
            fields: [talentSpecializations.talentId],
            references: [talents.id],
        }),
    }),
);
