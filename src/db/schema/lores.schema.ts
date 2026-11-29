import { relations } from 'drizzle-orm';
import { bigint, pgTable, text, unique, varchar } from 'drizzle-orm/pg-core';

import { abilitySpecializations } from './ability-specializations.schema.js';
import { spells } from './spells.schema.js';
import { talentSpecializations } from './talent-specializations.schema.js';

/**
 * A lore of magic, one per specialization of Magia Arcana or Magia del Caos
 * (e.g. Magia Arcana (Bestie)): how a character gets its spells.
 */
export const lores = pgTable(
    'lores',
    {
        id: bigint({ mode: 'number' }).primaryKey().generatedAlwaysAsIdentity(),
        name: varchar({ length: 64 }).notNull(),
        specializationId: bigint('specialization_id', { mode: 'number' })
            .notNull()
            .references(() => talentSpecializations.id),
        /** the Incanalare channelled: the generic one for lores with no Wind */
        windSpecializationId: bigint('wind_specialization_id', {
            mode: 'number',
        })
            .notNull()
            .references(() => abilitySpecializations.id),
        /** the lore's own rule */
        description: text().notNull(),
        ingredients: text(),
    },
    (table) => [
        unique('lores_unique').on(table.name),
        unique('lores_specialization_unique').on(table.specializationId),
    ],
);

export const loresRelations = relations(lores, ({ one, many }) => ({
    wind: one(abilitySpecializations, {
        fields: [lores.windSpecializationId],
        references: [abilitySpecializations.id],
    }),
    spells: many(spells),
}));
