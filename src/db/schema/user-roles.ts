import { relations } from 'drizzle-orm';
import { integer, pgTable, unique } from 'drizzle-orm/pg-core';

import { roles } from './roles.js';
import { users } from './users.js';

export const userRoles = pgTable(
    'user_roles',
    {
        id: integer().primaryKey().generatedAlwaysAsIdentity().notNull(),
        userId: integer('user_id')
            .notNull()
            .references(() => users.id),
        roleId: integer('role_id')
            .notNull()
            .references(() => roles.id),
    },
    (table) => [unique().on(table.roleId, table.userId)],
);

export const userRolesRelations = relations(userRoles, ({ one }) => ({
    user: one(users, {
        fields: [userRoles.userId],
        references: [users.id],
    }),
    role: one(roles, {
        fields: [userRoles.roleId],
        references: [roles.id],
    }),
}));
