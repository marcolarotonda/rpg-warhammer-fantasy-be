import { relations } from 'drizzle-orm';
import { bigint, pgTable, unique } from 'drizzle-orm/pg-core';

import { roles } from './roles.js';
import { users } from './users.js';

export const userRoles = pgTable(
    'user_roles',
    {
        id: bigint({ mode: 'number' }).primaryKey().generatedAlwaysAsIdentity(),
        userId: bigint('user_id', { mode: 'number' })
            .notNull()
            .references(() => users.id, { onDelete: 'cascade' }),
        roleId: bigint('role_id', { mode: 'number' })
            .notNull()
            .references(() => roles.id),
    },
    (table) => [unique('user_roles_unique').on(table.userId, table.roleId)],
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
