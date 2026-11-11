import { sql } from 'drizzle-orm';
import {
    bigint,
    boolean,
    check,
    pgTable,
    text,
    varchar,
} from 'drizzle-orm/pg-core';

export const ITEM_QUALITY_KINDS = ['quality', 'flaw'] as const;
export type ItemQualityKind = (typeof ITEM_QUALITY_KINDS)[number];

/** weapon, armour, or any item (e.g. Durevole, Scadente) */
export const ITEM_QUALITY_SCOPES = ['weapon', 'armour', 'any'] as const;
export type ItemQualityScope = (typeof ITEM_QUALITY_SCOPES)[number];

/** The Qualities and Flaws of weapons, armour and items, from the manual (chapter XI). */
export const itemQualities = pgTable(
    'item_qualities',
    {
        id: bigint({ mode: 'number' }).primaryKey().generatedAlwaysAsIdentity(),
        name: varchar({ length: 64 }).notNull().unique('item_qualities_name'),
        kind: varchar({ length: 16 }).$type<ItemQualityKind>().notNull(),
        /** written with a grade, e.g. Scudo 2, Ricarica 3 */
        graded: boolean().notNull().default(false),
        appliesTo: varchar('applies_to', { length: 16 })
            .$type<ItemQualityScope>()
            .notNull(),
        description: text().notNull(),
    },
    () => [
        check('item_qualities_kind_check', sql`kind IN ('quality', 'flaw')`),
        check(
            'item_qualities_applies_to_check',
            sql`applies_to IN ('weapon', 'armour', 'any')`,
        ),
    ],
);
