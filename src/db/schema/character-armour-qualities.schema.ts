import { relations } from 'drizzle-orm';
import { bigint, pgTable, unique } from 'drizzle-orm/pg-core';

import { characterArmour } from './character-armour.schema.js';
import { itemQualities } from './item-qualities.schema.js';

/** The Qualities and Flaws of a character's armour, copied from the catalogue and editable. */
export const characterArmourQualities = pgTable(
    'character_armour_qualities',
    {
        id: bigint({ mode: 'number' }).primaryKey().generatedAlwaysAsIdentity(),
        characterArmourId: bigint('character_armour_id', { mode: 'number' })
            .notNull()
            .references(() => characterArmour.id, { onDelete: 'cascade' }),
        qualityId: bigint('quality_id', { mode: 'number' })
            .notNull()
            .references(() => itemQualities.id),
        grade: bigint({ mode: 'number' }),
    },
    (table) => [
        unique('character_armour_qualities_unique').on(
            table.characterArmourId,
            table.qualityId,
        ),
    ],
);

export const characterArmourQualitiesRelations = relations(
    characterArmourQualities,
    ({ one }) => ({
        armour: one(characterArmour, {
            fields: [characterArmourQualities.characterArmourId],
            references: [characterArmour.id],
        }),
        quality: one(itemQualities, {
            fields: [characterArmourQualities.qualityId],
            references: [itemQualities.id],
        }),
    }),
);
