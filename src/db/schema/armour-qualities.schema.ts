import { relations } from 'drizzle-orm';
import { bigint, pgTable, unique } from 'drizzle-orm/pg-core';

import { armour } from './armour.schema.js';
import { itemQualities } from './item-qualities.schema.js';

/** The Qualities and Flaws of a catalogue armour. */
export const armourQualities = pgTable(
    'armour_qualities',
    {
        id: bigint({ mode: 'number' }).primaryKey().generatedAlwaysAsIdentity(),
        armourId: bigint('armour_id', { mode: 'number' })
            .notNull()
            .references(() => armour.id, { onDelete: 'cascade' }),
        qualityId: bigint('quality_id', { mode: 'number' })
            .notNull()
            .references(() => itemQualities.id),
        grade: bigint({ mode: 'number' }),
    },
    (table) => [
        unique('armour_qualities_unique').on(table.armourId, table.qualityId),
    ],
);

export const armourQualitiesRelations = relations(
    armourQualities,
    ({ one }) => ({
        armour: one(armour, {
            fields: [armourQualities.armourId],
            references: [armour.id],
        }),
        quality: one(itemQualities, {
            fields: [armourQualities.qualityId],
            references: [itemQualities.id],
        }),
    }),
);
