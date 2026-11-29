import { relations } from 'drizzle-orm';
import { bigint, pgTable, text, unique, varchar } from 'drizzle-orm/pg-core';

import { cultBlessings } from './cult-blessings.schema.js';

/** A blessing of the manual, shared by several cults (cult_blessings). */
export const blessings = pgTable(
    'blessings',
    {
        id: bigint({ mode: 'number' }).primaryKey().generatedAlwaysAsIdentity(),
        name: varchar({ length: 64 }).notNull(),
        range: text().notNull(),
        targets: text().notNull(),
        duration: text().notNull(),
        description: text().notNull(),
    },
    (table) => [unique('blessings_unique').on(table.name)],
);

export const blessingsRelations = relations(blessings, ({ many }) => ({
    cults: many(cultBlessings),
}));
