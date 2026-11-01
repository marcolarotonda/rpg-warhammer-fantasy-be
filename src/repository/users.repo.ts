import type { Db } from '@/db/db.js';
import { schema } from '@/db/schema.js';
import type { UserWithRoles } from '@/db/schema/users.js';
import { UserInsertError } from '@/errors/users.errors.js';
import { eq } from 'drizzle-orm';

export function createUsersRepo(db: Db) {
    return {
        createUser: async (
            userId: string,
            tx: Db = db,
        ): Promise<{ id: number }> => {
            const [newUserId] = await tx
                .insert(schema.users)
                .values({ userId: userId })
                .returning({
                    userId: schema.users.userId,
                    id: schema.users.id,
                });
            if (!newUserId) {
                throw new UserInsertError(userId);
            }
            return newUserId;
        },
        findByUserId: async (
            userId: string,
        ): Promise<UserWithRoles | undefined> => {
            const user = await db.query.users.findFirst({
                with: {
                    userRoles: {
                        with: { role: true },
                    },
                },
                where: (users) => eq(users.userId, userId),
            });
            if (!user) {
                return undefined;
            }
            return {
                ...user,
                roles: user.userRoles.map((ur) => ur.role.name),
            };
        },
    };
}

export type UsersRepo = ReturnType<typeof createUsersRepo>;
