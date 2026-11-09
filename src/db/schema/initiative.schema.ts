import { bigint, integer, pgTable, varchar } from 'drizzle-orm/pg-core';

/** The current combat: one row per combatant, characters and NPCs alike. */
export const initiativeItems = pgTable('initiative', {
    id: bigint({ mode: 'number' }).primaryKey().generatedAlwaysAsIdentity(),
    combatant: varchar({ length: 64 }).notNull(),
    /** the Initiative characteristic: the higher, the sooner */
    value: integer().notNull(),
    /** breaks ties on `value` */
    agility: integer().notNull(),
    order: integer().notNull(),
});

export type InitiativeItemRow = typeof initiativeItems.$inferSelect;
export type InitiativeItemInsert = typeof initiativeItems.$inferInsert;
