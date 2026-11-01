import { relations } from 'drizzle-orm';
import { bigint, pgTable, unique, varchar } from 'drizzle-orm/pg-core';

import { abilities } from './abilities.schema.js';

export const abilitySpecializations = pgTable(
    'ability_specializations',
    {
        id: bigint({ mode: 'number' }).primaryKey().generatedAlwaysAsIdentity(),
        abilityId: bigint('ability_id', { mode: 'number' })
            .notNull()
            .references(() => abilities.id),
        name: varchar({ length: 64 }),
    },
    (table) => [
        unique('ability_specializations_unique')
            .on(table.abilityId, table.name)
            .nullsNotDistinct(),
    ],
);

export const abilitySpecializationsRelations = relations(
    abilitySpecializations,
    ({ one }) => ({
        ability: one(abilities, {
            fields: [abilitySpecializations.abilityId],
            references: [abilities.id],
        }),
    }),
);
