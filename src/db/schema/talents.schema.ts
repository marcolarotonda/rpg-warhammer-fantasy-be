import { relations, sql } from 'drizzle-orm';
import {
    bigint,
    boolean,
    check,
    integer,
    pgTable,
    text,
    unique,
    varchar,
} from 'drizzle-orm/pg-core';

import { characteristics } from './characteristics.schema.js';

export const talents = pgTable(
    'talents',
    {
        id: bigint({ mode: 'number' }).primaryKey().generatedAlwaysAsIdentity(),
        name: varchar({ length: 64 }).notNull(),
        description: text().notNull(),
        group: boolean().notNull(),
        maxType: text('max_type').notNull(),
        maxValue: integer('max_value'),
        maxCharacteristicId: bigint('max_characteristic_id', {
            mode: 'number',
        }).references(() => characteristics.id),
        tests: text(),
    },
    (table) => [
        unique('talents_unique').on(table.name),
        check(
            'talents_max_type_check',
            sql`max_type = ANY (ARRAY['fixed'::text, 'characteristic_bonus'::text, 'unlimited'::text, 'special'::text])`,
        ),
    ],
);

export const talentsRelations = relations(talents, ({ one }) => ({
    /** the characteristic whose bonus is the max, for 'characteristic_bonus' */
    maxCharacteristic: one(characteristics, {
        fields: [talents.maxCharacteristicId],
        references: [characteristics.id],
    }),
}));
