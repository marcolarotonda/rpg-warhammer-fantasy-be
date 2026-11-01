import { relations } from 'drizzle-orm';
import { bigint, boolean, pgTable, unique, varchar } from 'drizzle-orm/pg-core';

import { characteristics } from './characteristics.schema.js';

export const abilities = pgTable(
    'abilities',
    {
        id: bigint({ mode: 'number' }).primaryKey().generatedAlwaysAsIdentity(),
        name: varchar({ length: 64 }).notNull(),
        basic: boolean().notNull(),
        group: boolean().notNull(),
        characteristicId: bigint('characteristic_id', { mode: 'number' })
            .notNull()
            .references(() => characteristics.id),
    },
    (table) => [unique('abilities_unique').on(table.name)],
);

export const abilitiesRelations = relations(abilities, ({ one }) => ({
    characteristic: one(characteristics, {
        fields: [abilities.characteristicId],
        references: [characteristics.id],
    }),
}));
