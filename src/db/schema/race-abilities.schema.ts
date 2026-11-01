import { relations } from 'drizzle-orm';
import { bigint, pgTable, unique } from 'drizzle-orm/pg-core';

import { abilitySpecializations } from './ability-specializations.schema.js';
import { races } from './races.schema.js';

export const raceAbilities = pgTable(
    'race_abilities',
    {
        id: bigint({ mode: 'number' }).primaryKey().generatedAlwaysAsIdentity(),
        raceId: bigint('race_id', { mode: 'number' })
            .notNull()
            .references(() => races.id),
        specializationId: bigint('specialization_id', { mode: 'number' })
            .notNull()
            .references(() => abilitySpecializations.id),
    },
    (table) => [
        unique('race_abilities_unique').on(
            table.raceId,
            table.specializationId,
        ),
    ],
);

export const raceAbilitiesRelations = relations(raceAbilities, ({ one }) => ({
    race: one(races, {
        fields: [raceAbilities.raceId],
        references: [races.id],
    }),
    specialization: one(abilitySpecializations, {
        fields: [raceAbilities.specializationId],
        references: [abilitySpecializations.id],
    }),
}));
