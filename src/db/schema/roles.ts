import { bigint, pgTable, varchar } from 'drizzle-orm/pg-core';

export const roles = pgTable('roles', {
    id: bigint({ mode: 'number' }).primaryKey().generatedAlwaysAsIdentity(),
    name: varchar({ length: 256 }).notNull().unique(),
});

export type Role = typeof roles.$inferSelect;
