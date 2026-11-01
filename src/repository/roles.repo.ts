import type { Db } from '@/db/db.js';
import { type Role, roles } from '@/db/schema/roles.js';
import { eq } from 'drizzle-orm';

export function createRolesRepo(db: Db) {
    return {
        getRoleByName: async (
            role: string,
            tx: Db = db,
        ): Promise<Role | undefined> => {
            return await tx.query.roles.findFirst({
                where: eq(roles.name, role),
            });
        },
        insertRole: async (name: string, tx: Db = db): Promise<Role> => {
            const [role] = await tx.insert(roles).values({ name }).returning();
            if (!role) {
                throw new Error();
            }
            return role;
        },
    };
}

export type RolesRepo = ReturnType<typeof createRolesRepo>;
