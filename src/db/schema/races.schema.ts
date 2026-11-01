import { relations, sql } from 'drizzle-orm';
import {
    bigint,
    boolean,
    check,
    integer,
    pgTable,
    unique,
    varchar,
} from 'drizzle-orm/pg-core';

import { raceAbilities } from './race-abilities.schema.js';
import { raceCharacteristics } from './race-characteristics.schema.js';
import { raceRandomTalents } from './race-random-talents.schema.js';
import { raceTalentGroups } from './race-talent-groups.schema.js';
import { raceTalents } from './race-talents.schema.js';

export const races = pgTable(
    'races',
    {
        id: bigint({ mode: 'number' }).primaryKey().generatedAlwaysAsIdentity(),
        name: varchar({ length: 64 }).notNull(),
        fate: integer().notNull(),
        resilience: integer().notNull(),
        extraPoints: integer('extra_points').notNull(),
        movement: integer().notNull(),
        woundsUseStrength: boolean('wounds_use_strength').notNull(),
    },
    (table) => [
        unique('races_unique').on(table.name),
        check(
            'races_values_check',
            sql`(fate >= 0) AND (resilience >= 0) AND (extra_points >= 0) AND (movement > 0)`,
        ),
    ],
);

export const racesRelations = relations(races, ({ one, many }) => ({
    characteristics: many(raceCharacteristics),
    abilities: many(raceAbilities),
    talents: many(raceTalents),
    talentGroups: many(raceTalentGroups),
    randomTalents: one(raceRandomTalents),
}));
