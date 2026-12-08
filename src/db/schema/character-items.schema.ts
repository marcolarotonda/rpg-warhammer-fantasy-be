import { relations } from 'drizzle-orm';
import { bigint, pgTable, unique, varchar } from 'drizzle-orm/pg-core';

import { characters } from './characters.schema.js';

/**
 * The generic items a character carries (not weapons or armour), saved per character with no
 * catalogue: the user types them in. The price is optional and, like the money, split into
 * Corone, Scellini and Penny; a null part is not shown.
 */
export const characterItems = pgTable(
    'character_items',
    {
        id: bigint({ mode: 'number' }).primaryKey().generatedAlwaysAsIdentity(),
        characterId: bigint('character_id', { mode: 'number' })
            .notNull()
            .references(() => characters.id, { onDelete: 'cascade' }),
        name: varchar({ length: 256 }).notNull(),
        quantity: bigint({ mode: 'number' }).notNull().default(1),
        priceGold: bigint('price_gold', { mode: 'number' }),
        priceSilver: bigint('price_silver', { mode: 'number' }),
        priceCopper: bigint('price_copper', { mode: 'number' }),
    },
    (table) => [
        unique('character_items_unique').on(table.characterId, table.name),
    ],
);

export const characterItemsRelations = relations(characterItems, ({ one }) => ({
    character: one(characters, {
        fields: [characterItems.characterId],
        references: [characters.id],
    }),
}));
