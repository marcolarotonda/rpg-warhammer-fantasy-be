import { bigint, integer, pgTable, unique, varchar } from 'drizzle-orm/pg-core';

export const characteristics = pgTable(
    'characteristics',
    {
        id: bigint({ mode: 'number' }).primaryKey().generatedAlwaysAsIdentity(),
        name: varchar({ length: 32 }).notNull(),
        order: integer().notNull(),
    },
    (table) => [
        unique('characteristic_name').on(table.name),
        unique('characteristics_unique').on(table.order),
    ],
);
