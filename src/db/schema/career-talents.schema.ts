import { relations } from 'drizzle-orm';
import { bigint, pgTable, smallint, unique } from 'drizzle-orm/pg-core';

import { careers } from './careers.schema.js';
import { talentSpecializations } from './talent-specializations.schema.js';

export const careerTalents = pgTable(
    'career_talents',
    {
        id: bigint({ mode: 'number' }).primaryKey().generatedAlwaysAsIdentity(),
        careerId: bigint('career_id', { mode: 'number' })
            .notNull()
            .references(() => careers.id),
        level: bigint({ mode: 'number' }).notNull(),
        specializationId: bigint('specialization_id', { mode: 'number' })
            .notNull()
            .references(() => talentSpecializations.id),
        choiceGroup: smallint('choice_group'),
    },
    (table) => [
        unique('career_talents_unique').on(
            table.careerId,
            table.specializationId,
            table.level,
        ),
    ],
);

export const careerTalentsRelations = relations(careerTalents, ({ one }) => ({
    career: one(careers, {
        fields: [careerTalents.careerId],
        references: [careers.id],
    }),
    specialization: one(talentSpecializations, {
        fields: [careerTalents.specializationId],
        references: [talentSpecializations.id],
    }),
}));
