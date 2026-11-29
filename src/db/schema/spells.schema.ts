import { relations, sql } from 'drizzle-orm';
import {
    bigint,
    check,
    integer,
    pgTable,
    text,
    unique,
    varchar,
} from 'drizzle-orm/pg-core';

import { lores } from './lores.schema.js';

/** minor: with Magia Minore; arcane: with any lore; lore: with the lore of loreId */
export const SPELL_KINDS = ['minor', 'arcane', 'lore'] as const;
export type SpellKind = (typeof SPELL_KINDS)[number];

/** A spell of the manual. */
export const spells = pgTable(
    'spells',
    {
        id: bigint({ mode: 'number' }).primaryKey().generatedAlwaysAsIdentity(),
        kind: text().$type<SpellKind>().notNull(),
        loreId: bigint('lore_id', { mode: 'number' }).references(
            () => lores.id,
        ),
        name: varchar({ length: 64 }).notNull(),
        /** Valore di Lancio */
        cn: integer().notNull(),
        range: text().notNull(),
        targets: text().notNull(),
        duration: text().notNull(),
        description: text().notNull(),
    },
    (table) => [
        unique('spells_unique').on(table.loreId, table.name).nullsNotDistinct(),
        check('spells_kind_check', sql`kind IN ('minor', 'arcane', 'lore')`),
        check(
            'spells_lore_check',
            sql`(kind = 'lore') = (lore_id IS NOT NULL)`,
        ),
        check('spells_cn_check', sql`cn >= 0`),
    ],
);

export const spellsRelations = relations(spells, ({ one }) => ({
    lore: one(lores, {
        fields: [spells.loreId],
        references: [lores.id],
    }),
}));
