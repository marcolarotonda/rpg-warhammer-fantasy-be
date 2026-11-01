import { bigint, pgTable, unique, varchar } from 'drizzle-orm/pg-core';

export const tiers = pgTable(
    'tiers',
    {
        id: bigint({ mode: 'number' }).primaryKey().generatedAlwaysAsIdentity(),
        name: varchar().notNull(),
        order: bigint({ mode: 'number' }).notNull(),
    },
    (table) => [unique('tiers_unique').on(table.name)],
);
