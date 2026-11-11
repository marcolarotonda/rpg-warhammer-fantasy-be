import { relations } from 'drizzle-orm';
import { bigint, pgTable, unique } from 'drizzle-orm/pg-core';

import { itemQualities } from './item-qualities.schema.js';
import { weapons } from './weapons.schema.js';

/** The Qualities and Flaws of a catalogue weapon. */
export const weaponQualities = pgTable(
    'weapon_qualities',
    {
        id: bigint({ mode: 'number' }).primaryKey().generatedAlwaysAsIdentity(),
        weaponId: bigint('weapon_id', { mode: 'number' })
            .notNull()
            .references(() => weapons.id, { onDelete: 'cascade' }),
        qualityId: bigint('quality_id', { mode: 'number' })
            .notNull()
            .references(() => itemQualities.id),
        /** only for graded qualities */
        grade: bigint({ mode: 'number' }),
    },
    (table) => [
        unique('weapon_qualities_unique').on(table.weaponId, table.qualityId),
    ],
);

export const weaponQualitiesRelations = relations(
    weaponQualities,
    ({ one }) => ({
        weapon: one(weapons, {
            fields: [weaponQualities.weaponId],
            references: [weapons.id],
        }),
        quality: one(itemQualities, {
            fields: [weaponQualities.qualityId],
            references: [itemQualities.id],
        }),
    }),
);
