import { relations, sql } from 'drizzle-orm';
import {
    bigint,
    boolean,
    check,
    pgTable,
    text,
    varchar,
} from 'drizzle-orm/pg-core';

import { weaponQualities } from './weapon-qualities.schema.js';

export const WEAPON_KINDS = ['melee', 'ranged'] as const;
export type WeaponKind = (typeof WEAPON_KINDS)[number];

/** Reach of melee weapons, shortest first (manual p. 297). */
export const WEAPON_REACHES = [
    'Personale',
    'Molto Corta',
    'Corta',
    'Media',
    'Lunga',
    'Molto Lunga',
    'Enorme',
] as const;
export type WeaponReach = (typeof WEAPON_REACHES)[number];

/**
 * Shared by the catalogue and the character's weapons: melee weapons have a reach and no range,
 * ranged ones a range (metres, or a formula like "BF×2") and no reach. The reach can be missing
 * (e.g. Arma Improvvisata: "Varia").
 */
export const weaponKindCheck = (table: string) =>
    check(
        `${table}_kind_check`,
        sql.raw(
            `(kind = 'melee' AND range IS NULL) OR (kind = 'ranged' AND reach IS NULL)`,
        ),
    );

export const weaponReachCheck = (table: string) =>
    check(
        `${table}_reach_check`,
        sql.raw(
            `reach IS NULL OR reach IN (${WEAPON_REACHES.map((r) => `'${r}'`).join(', ')})`,
        ),
    );

/** The weapons of the manual (chapter XI): picked from here, then copied to the character. */
export const weapons = pgTable(
    'weapons',
    {
        id: bigint({ mode: 'number' }).primaryKey().generatedAlwaysAsIdentity(),
        name: varchar({ length: 256 }).notNull().unique('weapons_name'),
        /** the Mischia/Mira specialization it uses, e.g. Armi in Asta */
        group: varchar({ length: 64 }).notNull(),
        kind: varchar({ length: 16 }).$type<WeaponKind>().notNull(),
        twoHanded: boolean('two_handed').notNull().default(false),
        reach: varchar({ length: 16 }).$type<WeaponReach>(),
        range: varchar({ length: 32 }),
        /** added to the SL; null when the manual gives none (e.g. Lazo) or a special one */
        damage: bigint({ mode: 'number' }),
        /** the damage is +BF+damage */
        damageAddsSb: boolean('damage_adds_sb').notNull().default(false),
        /** null when the manual says "Vario" */
        encumbrance: bigint({ mode: 'number' }),
        priceGold: bigint('price_gold', { mode: 'number' }),
        priceSilver: bigint('price_silver', { mode: 'number' }),
        priceCopper: bigint('price_copper', { mode: 'number' }),
        availability: varchar({ length: 16 }),
        /** footnotes of the manual tables */
        notes: text(),
    },
    () => [weaponKindCheck('weapons'), weaponReachCheck('weapons')],
);

export const weaponsRelations = relations(weapons, ({ many }) => ({
    qualities: many(weaponQualities),
}));
