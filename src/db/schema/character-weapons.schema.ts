import { relations } from 'drizzle-orm';
import { bigint, boolean, pgTable, text, varchar } from 'drizzle-orm/pg-core';

import { characterWeaponQualities } from './character-weapon-qualities.schema.js';
import { characters } from './characters.schema.js';
import {
    type WeaponKind,
    type WeaponReach,
    weaponKindCheck,
    weaponReachCheck,
    weapons,
} from './weapons.schema.js';

/**
 * The weapons of a character. Added from the catalogue, the values are copied: from then on the
 * row is independent (a weapon can become Durevole, get damaged, be renamed) and the catalogue
 * changes do not touch it. weapon_id only records where it came from; null for a custom weapon,
 * or once the catalogue weapon is deleted.
 */
export const characterWeapons = pgTable(
    'character_weapons',
    {
        id: bigint({ mode: 'number' }).primaryKey().generatedAlwaysAsIdentity(),
        characterId: bigint('character_id', { mode: 'number' })
            .notNull()
            .references(() => characters.id, { onDelete: 'cascade' }),
        weaponId: bigint('weapon_id', { mode: 'number' }).references(
            () => weapons.id,
            { onDelete: 'set null' },
        ),
        name: varchar({ length: 256 }).notNull(),
        group: varchar({ length: 64 }).notNull(),
        kind: varchar({ length: 16 }).$type<WeaponKind>().notNull(),
        twoHanded: boolean('two_handed').notNull().default(false),
        reach: varchar({ length: 16 }).$type<WeaponReach>(),
        range: varchar({ length: 32 }),
        damage: bigint({ mode: 'number' }),
        damageAddsSb: boolean('damage_adds_sb').notNull().default(false),
        priceGold: bigint('price_gold', { mode: 'number' }),
        priceSilver: bigint('price_silver', { mode: 'number' }),
        priceCopper: bigint('price_copper', { mode: 'number' }),
        notes: text(),
        /** in hand: only a wielded shield adds its Armour Points (added not wielded) */
        wielded: boolean().notNull().default(false),
    },
    () => [
        weaponKindCheck('character_weapons'),
        weaponReachCheck('character_weapons'),
    ],
);

export const characterWeaponsRelations = relations(
    characterWeapons,
    ({ one, many }) => ({
        character: one(characters, {
            fields: [characterWeapons.characterId],
            references: [characters.id],
        }),
        weapon: one(weapons, {
            fields: [characterWeapons.weaponId],
            references: [weapons.id],
        }),
        qualities: many(characterWeaponQualities),
    }),
);
