import { relations } from 'drizzle-orm';
import { bigint, boolean, pgTable, text, varchar } from 'drizzle-orm/pg-core';

import { armour, armourChecks, armourColumns } from './armour.schema.js';
import { characterArmourQualities } from './character-armour-qualities.schema.js';
import { characters } from './characters.schema.js';

/**
 * The armour of a character. As for weapons, the catalogue values are copied when added and
 * the row is independent from then on; armour_id only records where it came from (null for a
 * custom piece, or once the catalogue one is deleted).
 */
export const characterArmour = pgTable(
    'character_armour',
    {
        id: bigint({ mode: 'number' }).primaryKey().generatedAlwaysAsIdentity(),
        characterId: bigint('character_id', { mode: 'number' })
            .notNull()
            .references(() => characters.id, { onDelete: 'cascade' }),
        armourId: bigint('armour_id', { mode: 'number' }).references(
            () => armour.id,
            { onDelete: 'set null' },
        ),
        name: varchar({ length: 256 }).notNull(),
        group: varchar({ length: 64 }).notNull(),
        ...armourColumns(),
        priceGold: bigint('price_gold', { mode: 'number' }),
        priceSilver: bigint('price_silver', { mode: 'number' }),
        priceCopper: bigint('price_copper', { mode: 'number' }),
        notes: text(),
        /** only the pieces worn add their Armour Points (a character wears one armour at a time) */
        worn: boolean().notNull().default(false),
    },
    () => armourChecks('character_armour'),
);

export const characterArmourRelations = relations(
    characterArmour,
    ({ one, many }) => ({
        character: one(characters, {
            fields: [characterArmour.characterId],
            references: [characters.id],
        }),
        armour: one(armour, {
            fields: [characterArmour.armourId],
            references: [armour.id],
        }),
        qualities: many(characterArmourQualities),
    }),
);
