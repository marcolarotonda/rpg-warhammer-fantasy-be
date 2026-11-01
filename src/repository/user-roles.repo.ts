import type { Db } from '@/db/db.js';
import { userRoles } from '@/db/index.js';

export function createUserRolesRepo(db: Db) {
    return {
        insertUserRole: async (
            userId: number,
            roleId: number,
            tx: Db = db,
        ): Promise<void> => {
            await tx.insert(userRoles).values([{ userId, roleId }]);
        },
    };
}

export type UserRolesRepo = ReturnType<typeof createUserRolesRepo>;
