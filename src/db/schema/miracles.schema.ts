import { relations } from 'drizzle-orm';
import { bigint, pgTable, text, unique, varchar } from 'drizzle-orm/pg-core';

import { cults } from './cults.schema.js';

/** A miracle of the manual: each belongs to one cult. */
export const miracles = pgTable(
    'miracles',
    {
        id: bigint({ mode: 'number' }).primaryKey().generatedAlwaysAsIdentity(),
        cultId: bigint('cult_id', { mode: 'number' })
            .notNull()
            .references(() => cults.id),
        name: varchar({ length: 64 }).notNull(),
        range: text().notNull(),
        targets: text().notNull(),
        duration: text().notNull(),
        description: text().notNull(),
    },
    (table) => [unique('miracles_unique').on(table.cultId, table.name)],
);

export const miraclesRelations = relations(miracles, ({ one }) => ({
    cult: one(cults, {
        fields: [miracles.cultId],
        references: [cults.id],
    }),
}));
