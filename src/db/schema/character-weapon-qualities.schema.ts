import { relations } from 'drizzle-orm';
import { bigint, pgTable, unique } from 'drizzle-orm/pg-core';

import { characterWeapons } from './character-weapons.schema.js';
import { itemQualities } from './item-qualities.schema.js';

/** The Qualities and Flaws of a character's weapon, copied from the catalogue and editable. */
export const characterWeaponQualities = pgTable(
    'character_weapon_qualities',
    {
        id: bigint({ mode: 'number' }).primaryKey().generatedAlwaysAsIdentity(),
        characterWeaponId: bigint('character_weapon_id', { mode: 'number' })
            .notNull()
            .references(() => characterWeapons.id, { onDelete: 'cascade' }),
        qualityId: bigint('quality_id', { mode: 'number' })
            .notNull()
            .references(() => itemQualities.id),
        grade: bigint({ mode: 'number' }),
    },
    (table) => [
        unique('character_weapon_qualities_unique').on(
            table.characterWeaponId,
            table.qualityId,
        ),
    ],
);

export const characterWeaponQualitiesRelations = relations(
    characterWeaponQualities,
    ({ one }) => ({
        weapon: one(characterWeapons, {
            fields: [characterWeaponQualities.characterWeaponId],
            references: [characterWeapons.id],
        }),
        quality: one(itemQualities, {
            fields: [characterWeaponQualities.qualityId],
            references: [itemQualities.id],
        }),
    }),
);
