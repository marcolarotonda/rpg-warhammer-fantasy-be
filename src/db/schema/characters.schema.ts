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
import { characterMiracles } from './character-miracles.schema.js';
import { characterSpells } from './character-spells.schema.js';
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
            .references(() => users.id, { onDelete: 'cascade' }),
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
        // the max of the pools (wounds, fortune, resolve) is not stored: it
        // follows from characteristics, fate, resilience and talents
        healthCurrent: bigint('health_current', { mode: 'number' }).notNull(),
        /** a single value: spent and awarded, it has no max of its own */
        fate: bigint({ mode: 'number' }).notNull(),
        fortuneCurrent: bigint('fortune_current', { mode: 'number' }).notNull(),
        /** a single value, as fate */
        resilience: bigint({ mode: 'number' }).notNull(),
        resolveCurrent: bigint('resolve_current', { mode: 'number' }).notNull(),
        /** race extra points, kept apart from fate and resilience */
        extraPoints: bigint('extra_points', { mode: 'number' })
            .notNull()
            .default(0),
        tierId: bigint('tier_id', { mode: 'number' })
            .notNull()
            .references(() => tiers.id),
        standing: bigint({ mode: 'number' }).notNull(),
        /** Sin Points of the Blessed (Benedizione, Invocazione): no max */
        sin: bigint({ mode: 'number' }).notNull().default(0),
    },
    (table) => [
        unique('characters_unique').on(table.userId, table.name),
        check('characters_extra_points_check', sql`extra_points >= 0`),
        check('characters_sin_check', sql`sin >= 0`),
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
    miracles: many(characterMiracles),
    spells: many(characterSpells),
}));

export type CharacterInsert = typeof characters.$inferInsert;
