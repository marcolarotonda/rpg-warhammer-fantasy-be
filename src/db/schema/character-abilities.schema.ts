import { relations } from 'drizzle-orm';
import { bigint, pgTable, unique } from 'drizzle-orm/pg-core';

import { abilitySpecializations } from './ability-specializations.schema.js';
import { characters } from './characters.schema.js';

export const characterAbilities = pgTable(
    'character_abilities',
    {
        id: bigint({ mode: 'number' }).primaryKey().generatedAlwaysAsIdentity(),
        characterId: bigint('character_id', { mode: 'number' })
            .notNull()
            .references(() => characters.id, { onDelete: 'cascade' }),
        specializationId: bigint('specialization_id', { mode: 'number' })
            .notNull()
            .references(() => abilitySpecializations.id),
        advancement: bigint({ mode: 'number' }).notNull().default(0),
    },
    (table) => [
        unique('character_abilities_unique').on(
            table.characterId,
            table.specializationId,
        ),
    ],
);

export const characterAbilitiesRelations = relations(
    characterAbilities,
    ({ one }) => ({
        character: one(characters, {
            fields: [characterAbilities.characterId],
            references: [characters.id],
        }),
        specialization: one(abilitySpecializations, {
            fields: [characterAbilities.specializationId],
            references: [abilitySpecializations.id],
        }),
    }),
);
