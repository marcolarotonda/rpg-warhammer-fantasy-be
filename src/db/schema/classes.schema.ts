import { relations } from 'drizzle-orm';
import { bigint, pgTable, unique, varchar } from 'drizzle-orm/pg-core';

import { careers } from './careers.schema.js';

export const classes = pgTable(
    'classes',
    {
        id: bigint({ mode: 'number' }).primaryKey().generatedAlwaysAsIdentity(),
        name: varchar({ length: 64 }).notNull(),
    },
    (table) => [unique('classes_unique').on(table.name)],
);

export const classesRelations = relations(classes, ({ many }) => ({
    careers: many(careers),
}));
