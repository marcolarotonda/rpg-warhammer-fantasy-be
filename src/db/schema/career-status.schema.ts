import { relations } from 'drizzle-orm';
import { bigint, pgTable, unique, varchar } from 'drizzle-orm/pg-core';

import { careers } from './careers.schema.js';
import { tiers } from './tiers.schema.js';

export const careerStatus = pgTable(
    'career_status',
    {
        id: bigint({ mode: 'number' }).primaryKey().generatedAlwaysAsIdentity(),
        careerId: bigint('career_id', { mode: 'number' })
            .notNull()
            .references(() => careers.id),
        level: bigint({ mode: 'number' }).notNull(),
        tierId: bigint('tier_id', { mode: 'number' })
            .notNull()
            .references(() => tiers.id),
        standing: bigint({ mode: 'number' }).notNull(),
        name: varchar({ length: 64 }).notNull(),
    },
    (table) => [unique('career_status_unique').on(table.careerId, table.level)],
);

export const careerStatusRelations = relations(careerStatus, ({ one }) => ({
    career: one(careers, {
        fields: [careerStatus.careerId],
        references: [careers.id],
    }),
    tier: one(tiers, {
        fields: [careerStatus.tierId],
        references: [tiers.id],
    }),
}));
