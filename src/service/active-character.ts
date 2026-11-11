import { ActiveCharacterNotFoundError } from '@/errors/characters.errors.js';
import { UserNotFoundError } from '@/errors/users.errors.js';
import type { CharactersRepo } from '@/repository/characters.repo.js';
import type { UsersRepo } from '@/repository/users.repo.js';

/** The id of the user's active character, or the 404 the routes expect. */
export async function findActiveCharacterId(
    usersRepo: Pick<UsersRepo, 'findByUserId'>,
    charactersRepo: Pick<CharactersRepo, 'findActiveId'>,
    userId: string,
): Promise<number> {
    const user = await usersRepo.findByUserId(userId);
    if (!user) {
        throw new UserNotFoundError(userId);
    }
    const characterId = await charactersRepo.findActiveId(user.id);
    if (characterId === undefined) {
        throw new ActiveCharacterNotFoundError(userId);
    }
    return characterId;
}
