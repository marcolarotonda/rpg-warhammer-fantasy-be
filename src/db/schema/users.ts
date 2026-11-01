import { relations } from 'drizzle-orm';
import { integer, pgTable, timestamp, uuid } from 'drizzle-orm/pg-core';

import { userRoles } from './user-roles.js';

export const users = pgTable('users', {
    id: integer().primaryKey().generatedAlwaysAsIdentity().notNull(),
    userId: uuid('user_id').notNull().unique(),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at')
        .notNull()
        .defaultNow()
        .$onUpdateFn(() => new Date()),
});

export const usersRelations = relations(users, ({ many }) => ({
    userRoles: many(userRoles),
}));

export type User = Pick<typeof users.$inferSelect, 'id' | 'userId'>;
export type UserWithRoles = User & {
    roles: string[];
};
