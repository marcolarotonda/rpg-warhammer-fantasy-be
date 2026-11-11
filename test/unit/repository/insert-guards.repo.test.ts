import type { Db } from '@/db/db.js';
import { UserInsertError } from '@/errors/users.errors.js';
import { createCharactersRepo } from '@/repository/characters.repo.js';
import { createInitiativeRepo } from '@/repository/initiative.repo.js';
import { createRolesRepo } from '@/repository/roles.repo.js';
import { createUsersRepo } from '@/repository/users.repo.js';
import { describe, expect, it, vi } from 'vitest';

/**
 * A database whose inserts return no row: Postgres always returns the inserted
 * one, so these guards are reachable only with a fake.
 */
function emptyInsertDb() {
    const returning = vi.fn().mockResolvedValue([]);
    const values = vi.fn().mockReturnValue({ returning });
    const insert = vi.fn().mockReturnValue({ values });
    return { db: { insert } as unknown as Db, insert, values };
}

describe('insert guards', () => {
    it('roles repo throws when no role is returned', async () => {
        const { db } = emptyInsertDb();

        await expect(createRolesRepo(db).insertRole('player')).rejects.toThrow(
            Error,
        );
    });

    it('users repo throws UserInsertError when no user is returned', async () => {
        const { db } = emptyInsertDb();

        await expect(createUsersRepo(db).createUser('uuid')).rejects.toThrow(
            UserInsertError,
        );
    });

    it('characters repo throws when no item is returned', async () => {
        const { db } = emptyInsertDb();

        await expect(
            createCharactersRepo(db).addItem(7, {
                name: 'Corda',
                quantity: 1,
                priceGold: null,
                priceSilver: null,
                priceCopper: null,
            }),
        ).rejects.toThrow('item not inserted for character 7');
    });
});

describe('initiative repo insert', () => {
    it('skips the query with no items', async () => {
        const { db, insert } = emptyInsertDb();

        await createInitiativeRepo(db).insert([]);

        expect(insert).not.toHaveBeenCalled();
    });
});
