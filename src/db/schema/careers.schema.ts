import { relations } from 'drizzle-orm';
import { bigint, pgTable, unique, varchar } from 'drizzle-orm/pg-core';

import { careerAbilities } from './career-abilities.schema.js';
import { careerCharacteristics } from './career-characteristics.schema.js';
import { careerStatus } from './career-status.schema.js';
import { careerTalents } from './career-talents.schema.js';
import { classes } from './classes.schema.js';

export const careers = pgTable(
    'careers',
    {
        id: bigint({ mode: 'number' }).primaryKey().generatedAlwaysAsIdentity(),
        name: varchar({ length: 64 }).notNull(),
        classId: bigint('class_id', { mode: 'number' })
            .notNull()
            .references(() => classes.id),
    },
    (table) => [unique('careers_unique').on(table.name)],
);

export const careersRelations = relations(careers, ({ one, many }) => ({
    class: one(classes, {
        fields: [careers.classId],
        references: [classes.id],
    }),
    status: many(careerStatus),
    characteristics: many(careerCharacteristics),
    abilities: many(careerAbilities),
    talents: many(careerTalents),
}));
