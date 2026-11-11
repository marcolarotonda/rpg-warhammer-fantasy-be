import { relations, sql } from 'drizzle-orm';
import {
    bigint,
    boolean,
    check,
    pgTable,
    unique,
    varchar,
} from 'drizzle-orm/pg-core';

import { characterAbilities } from './character-abilities.schema.js';
import { characterArmour } from './character-armour.schema.js';
import { characterCareers } from './character-careers.schema.js';
import { characterCharacteristics } from './character-characteristics.schema.js';
import { characterItems } from './character-items.schema.js';
import { characterTalents } from './character-talents.schema.js';
import { characterWeapons } from './character-weapons.schema.js';
import { races } from './races.schema.js';
import { tiers } from './tiers.schema.js';
import { users } from './users.js';

export const characters = pgTable(
    'characters',
    {
        id: bigint({ mode: 'number' }).primaryKey().generatedAlwaysAsIdentity(),
        userId: bigint('user_id', { mode: 'number' })
            .notNull()
            .references(() => users.id),
        name: varchar({ length: 256 }).notNull(),
        active: boolean().notNull().default(true),
        raceId: bigint('race_id', { mode: 'number' })
            .notNull()
            .references(() => races.id),
        // the total experience is exp_actual (not spent yet) + exp_spent
        expActual: bigint('exp_actual', { mode: 'number' })
            .notNull()
            .default(0),
        expSpent: bigint('exp_spent', { mode: 'number' }).notNull().default(0),
        moneyCopper: bigint('money_copper', { mode: 'number' })
            .notNull()
            .default(0),
        moneySilver: bigint('money_silver', { mode: 'number' })
            .notNull()
            .default(0),
        moneyGold: bigint('money_gold', { mode: 'number' })
            .notNull()
            .default(0),
        movement: bigint({ mode: 'number' }).notNull(),
        healthCurrent: bigint('health_current', { mode: 'number' }).notNull(),
        healthMax: bigint('health_max', { mode: 'number' }).notNull(),
        fateCurrent: bigint('fate_current', { mode: 'number' }).notNull(),
        fateMax: bigint('fate_max', { mode: 'number' }).notNull(),
        fortuneCurrent: bigint('fortune_current', { mode: 'number' }).notNull(),
        fortuneMax: bigint('fortune_max', { mode: 'number' }).notNull(),
        resilienceCurrent: bigint('resilience_current', {
            mode: 'number',
        }).notNull(),
        resilienceMax: bigint('resilience_max', { mode: 'number' }).notNull(),
        resolveCurrent: bigint('resolve_current', { mode: 'number' }).notNull(),
        resolveMax: bigint('resolve_max', { mode: 'number' }).notNull(),
        /** race extra points, kept apart from fate and resilience */
        extraPoints: bigint('extra_points', { mode: 'number' })
            .notNull()
            .default(0),
        tierId: bigint('tier_id', { mode: 'number' })
            .notNull()
            .references(() => tiers.id),
        standing: bigint({ mode: 'number' }).notNull(),
    },
    (table) => [
        unique('characters_unique').on(table.userId, table.name),
        check('characters_extra_points_check', sql`extra_points >= 0`),
    ],
);

export const charactersRelations = relations(characters, ({ one, many }) => ({
    race: one(races, {
        fields: [characters.raceId],
        references: [races.id],
    }),
    tier: one(tiers, {
        fields: [characters.tierId],
        references: [tiers.id],
    }),
    characteristics: many(characterCharacteristics),
    abilities: many(characterAbilities),
    talents: many(characterTalents),
    careers: many(characterCareers),
    items: many(characterItems),
    weapons: many(characterWeapons),
    armour: many(characterArmour),
}));

export type CharacterInsert = typeof characters.$inferInsert;
