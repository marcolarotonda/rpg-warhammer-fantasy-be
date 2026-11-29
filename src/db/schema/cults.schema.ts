import { relations } from 'drizzle-orm';
import { bigint, pgTable, unique, varchar } from 'drizzle-orm/pg-core';

import { cultBlessings } from './cult-blessings.schema.js';
import { miracles } from './miracles.schema.js';
import { talentSpecializations } from './talent-specializations.schema.js';

/**
 * A cult, one per god. The specializations of Benedizione and Invocazione of
 * its god (e.g. Benedizione (Sigmar)) are how a character gets its powers.
 */
export const cults = pgTable(
    'cults',
    {
        id: bigint({ mode: 'number' }).primaryKey().generatedAlwaysAsIdentity(),
        name: varchar({ length: 64 }).notNull(),
        blessingSpecializationId: bigint('blessing_specialization_id', {
            mode: 'number',
        })
            .notNull()
            .references(() => talentSpecializations.id),
        invocationSpecializationId: bigint('invocation_specialization_id', {
            mode: 'number',
        })
            .notNull()
            .references(() => talentSpecializations.id),
    },
    (table) => [
        unique('cults_unique').on(table.name),
        unique('cults_blessing_unique').on(table.blessingSpecializationId),
        unique('cults_invocation_unique').on(table.invocationSpecializationId),
    ],
);

export const cultsRelations = relations(cults, ({ many }) => ({
    blessings: many(cultBlessings),
    miracles: many(miracles),
}));
