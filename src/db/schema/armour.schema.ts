import { relations, sql } from 'drizzle-orm';
import {
    bigint,
    boolean,
    check,
    pgTable,
    text,
    varchar,
} from 'drizzle-orm/pg-core';

import { armourQualities } from './armour-qualities.schema.js';

/**
 * Shared by the catalogue and the character's armour: the four locations of the manual table
 * (Braccia and Gambe cover both sides), at least one, and non-negative Armour Points.
 */
export const armourColumns = () => ({
    coversHead: boolean('covers_head').notNull().default(false),
    coversArms: boolean('covers_arms').notNull().default(false),
    coversBody: boolean('covers_body').notNull().default(false),
    coversLegs: boolean('covers_legs').notNull().default(false),
    /** Armour Points on each covered location */
    ap: bigint({ mode: 'number' }).notNull(),
    /** e.g. "-10 Percepire" */
    penalty: varchar({ length: 128 }),
});

export const armourChecks = (table: string) => [
    check(
        `${table}_locations_check`,
        sql.raw('covers_head OR covers_arms OR covers_body OR covers_legs'),
    ),
    check(`${table}_ap_check`, sql.raw('ap >= 0')),
];

/** The armour of the manual (chapter XI): picked from here, then copied to the character. */
export const armour = pgTable(
    'armour',
    {
        id: bigint({ mode: 'number' }).primaryKey().generatedAlwaysAsIdentity(),
        name: varchar({ length: 256 }).notNull().unique('armour_name'),
        /** the material, e.g. Cuoio Morbido, Maglia, Piastre */
        group: varchar({ length: 64 }).notNull(),
        ...armourColumns(),
        encumbrance: bigint({ mode: 'number' }),
        priceGold: bigint('price_gold', { mode: 'number' }),
        priceSilver: bigint('price_silver', { mode: 'number' }),
        priceCopper: bigint('price_copper', { mode: 'number' }),
        availability: varchar({ length: 16 }),
        /** footnotes of the manual table */
        notes: text(),
    },
    () => armourChecks('armour'),
);

export const armourRelations = relations(armour, ({ many }) => ({
    qualities: many(armourQualities),
}));
