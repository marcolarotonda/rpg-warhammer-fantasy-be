import { relations } from 'drizzle-orm';
import { bigint, pgTable, smallint, unique } from 'drizzle-orm/pg-core';

import { abilitySpecializations } from './ability-specializations.schema.js';
import { careers } from './careers.schema.js';

export const careerAbilities = pgTable(
    'career_abilities',
    {
        id: bigint({ mode: 'number' }).primaryKey().generatedAlwaysAsIdentity(),
        careerId: bigint('career_id', { mode: 'number' })
            .notNull()
            .references(() => careers.id),
        specializationId: bigint('specialization_id', { mode: 'number' })
            .notNull()
            .references(() => abilitySpecializations.id),
        level: bigint({ mode: 'number' }).notNull(),
        choiceGroup: smallint('choice_group'),
    },
    (table) => [
        unique('career_abilities_unique').on(
            table.careerId,
            table.specializationId,
            table.level,
        ),
    ],
);

export const careerAbilitiesRelations = relations(
    careerAbilities,
    ({ one }) => ({
        career: one(careers, {
            fields: [careerAbilities.careerId],
            references: [careers.id],
        }),
        specialization: one(abilitySpecializations, {
            fields: [careerAbilities.specializationId],
            references: [abilitySpecializations.id],
        }),
    }),
);
