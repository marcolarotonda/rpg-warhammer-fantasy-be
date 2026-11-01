import { integer, pgTable, varchar } from 'drizzle-orm/pg-core';

export const roles = pgTable('roles', {
    id: integer().primaryKey().generatedAlwaysAsIdentity().notNull(),
    name: varchar({ length: 256 }).notNull().unique(),
});

export type Role = typeof roles.$inferSelect;
