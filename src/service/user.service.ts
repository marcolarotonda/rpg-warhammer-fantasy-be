import type { Db } from '@/db/db.js';
import type { UserWithRoles } from '@/db/schema/users.js';
import {
    UserAlreadyRegisteredError,
    UserNotFoundError,
} from '@/errors/users.errors.js';
import type { RolesRepo } from '@/repository/roles.repo.js';
import type { UserRolesRepo } from '@/repository/user-roles.repo.js';
import type { UsersRepo } from '@/repository/users.repo.js';

export type GameRole = 'player' | 'master';

export function createUsersService(
    userRepo: UsersRepo,
    rolesRepo: RolesRepo,
    userRolesRepo: UserRolesRepo,
    db: Db,
) {
    return {
        getUser: async (userId: string): Promise<UserWithRoles> => {
            const user = await userRepo.findByUserId(userId);
            if (!user) {
                throw new UserNotFoundError(userId);
            }
            return user;
        },
        /** The role is chosen by the user on first access to the game. */
        createUser: async (
            userId: string,
            roleName: GameRole,
        ): Promise<void> => {
            const user = await userRepo.findByUserId(userId);
            if (user) {
                throw new UserAlreadyRegisteredError(userId);
            }

            await db.transaction(async (tx) => {
                const { id } = await userRepo.createUser(userId, tx);

                let role = await rolesRepo.getRoleByName(roleName, tx);
                if (!role) {
                    role = await rolesRepo.insertRole(roleName, tx);
                }
                await userRolesRepo.insertUserRole(id, role.id, tx);
            });
        },
    };
}

export type UsersService = ReturnType<typeof createUsersService>;
