import { relations } from 'drizzle-orm';
import { bigint, pgTable, primaryKey } from 'drizzle-orm/pg-core';

import { blessings } from './blessings.schema.js';
import { cults } from './cults.schema.js';

/** The six blessings of each cult. */
export const cultBlessings = pgTable(
    'cult_blessings',
    {
        cultId: bigint('cult_id', { mode: 'number' })
            .notNull()
            .references(() => cults.id),
        blessingId: bigint('blessing_id', { mode: 'number' })
            .notNull()
            .references(() => blessings.id),
    },
    (table) => [
        primaryKey({
            name: 'cult_blessings_pk',
            columns: [table.cultId, table.blessingId],
        }),
    ],
);

export const cultBlessingsRelations = relations(cultBlessings, ({ one }) => ({
    cult: one(cults, {
        fields: [cultBlessings.cultId],
        references: [cults.id],
    }),
    blessing: one(blessings, {
        fields: [cultBlessings.blessingId],
        references: [blessings.id],
    }),
}));
