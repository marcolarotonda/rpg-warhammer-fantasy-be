import {
    CharacterMiracleNotFoundError,
    InvocationMissingError,
    MiracleAlreadyOwnedError,
    MiracleNotFoundError,
    MiracleOfAnotherCultError,
} from '@/errors/faith.errors.js';
import type { CharacterMiraclesRepo } from '@/repository/character-miracles.repo.js';
import type { CharactersRepo } from '@/repository/characters.repo.js';
import type { FaithRepo } from '@/repository/faith.repo.js';
import type { UsersRepo } from '@/repository/users.repo.js';
import { createFaithService } from '@/service/faith.service.js';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mockUsersRepo = { findByUserId: vi.fn() };
const mockCharactersRepo = {
    findActiveId: vi.fn(),
    findTalentSpecializationIds: vi.fn(),
};
const mockFaithRepo = {
    findCultsBySpecializations: vi.fn(),
    findBlessings: vi.fn(),
    findMiracles: vi.fn(),
    findMiracle: vi.fn(),
};
const mockCharacterMiraclesRepo = {
    findMiracleIds: vi.fn(),
    add: vi.fn(),
    remove: vi.fn(),
};

const service = createFaithService(
    mockUsersRepo as unknown as UsersRepo,
    mockCharactersRepo as unknown as CharactersRepo,
    mockFaithRepo as unknown as FaithRepo,
    mockCharacterMiraclesRepo as unknown as CharacterMiraclesRepo,
);

/** Benedizione (Sigmar) is specialization 11, Invocazione (Sigmar) 12; Ulric 21 and 22. */
const sigmar = {
    id: 1,
    name: 'Sigmar',
    blessingSpecializationId: 11,
    invocationSpecializationId: 12,
};
const ulric = {
    id: 2,
    name: 'Ulric',
    blessingSpecializationId: 21,
    invocationSpecializationId: 22,
};

function prayer(id: number, name: string, cultId = sigmar.id) {
    return {
        id,
        cultId,
        name,
        range: '6m',
        targets: '1',
        duration: '6 Round',
        description: `${name} description`,
    };
}

/** The miracle as the service returns it: without its cult. */
function toPrayer(miracle: ReturnType<typeof prayer>) {
    const { id, name, range, targets, duration, description } = miracle;
    return { id, name, range, targets, duration, description };
}

const comet = prayer(1, 'Cometa a Due Code');
const soulfire = prayer(2, 'Fuoco dell’Anima');
const hammer = prayer(3, 'Ardente Martello di Sigmar');
const frost = prayer(9, 'Brina Gelida', ulric.id);

beforeEach(() => {
    vi.resetAllMocks();
    mockUsersRepo.findByUserId.mockResolvedValue({ id: 1 });
    mockCharactersRepo.findActiveId.mockResolvedValue(10);
    mockFaithRepo.findCultsBySpecializations.mockImplementation(
        async (ids: number[]) =>
            [sigmar, ulric].filter(
                (c) =>
                    ids.includes(c.blessingSpecializationId) ||
                    ids.includes(c.invocationSpecializationId),
            ),
    );
    mockFaithRepo.findMiracles.mockImplementation(async (cultId: number) =>
        [hammer, comet, soulfire, frost].filter((m) => m.cultId === cultId),
    );
    mockCharacterMiraclesRepo.findMiracleIds.mockResolvedValue([]);
});

describe('findForCharacter', () => {
    it('is null without Benedizione and Invocazione', async () => {
        const faith = await service.findForCharacter(10, [5, 6]);

        expect(faith).toBeNull();
        expect(mockFaithRepo.findBlessings).not.toHaveBeenCalled();
    });

    it('gives all the blessings of the cult with Benedizione only', async () => {
        const blessing = prayer(7, 'Benedizione della Battaglia');
        mockFaithRepo.findBlessings.mockResolvedValue([blessing]);

        const faith = await service.findForCharacter(10, [5, 11]);

        expect(mockFaithRepo.findBlessings).toHaveBeenCalledWith(sigmar.id);
        expect(faith).toEqual({
            blessing: {
                cult: { id: 1, name: 'Sigmar' },
                blessings: [toPrayer(blessing)],
            },
            invocation: null,
        });
    });

    it('gives the miracles picked of the cult of Invocazione', async () => {
        mockFaithRepo.findBlessings.mockResolvedValue([]);
        // the miracle of Ulric stays stored but is not of the cult
        mockCharacterMiraclesRepo.findMiracleIds.mockResolvedValue([
            comet.id,
            frost.id,
        ]);

        const faith = await service.findForCharacter(10, [11, 12]);

        expect(faith?.invocation).toEqual({
            cult: { id: 1, name: 'Sigmar' },
            miracles: [toPrayer(comet)],
        });
    });

    it('takes each cult from its own talent', async () => {
        mockFaithRepo.findBlessings.mockResolvedValue([]);

        const faith = await service.findForCharacter(10, [11, 22]);

        expect(faith?.blessing?.cult.name).toBe('Sigmar');
        expect(faith?.invocation?.cult.name).toBe('Ulric');
    });
});

describe('findAvailableMiracles', () => {
    it('lists the miracles of the cult not picked, costing 100 XP for each known', async () => {
        mockCharactersRepo.findTalentSpecializationIds.mockResolvedValue([12]);
        mockCharacterMiraclesRepo.findMiracleIds.mockResolvedValue([
            comet.id,
            frost.id,
        ]);

        const available = await service.findAvailableMiracles('userId');

        expect(available).toEqual([
            { ...toPrayer(hammer), cost: 100 },
            { ...toPrayer(soulfire), cost: 100 },
        ]);
    });

    it('makes the first miracle free', async () => {
        mockCharactersRepo.findTalentSpecializationIds.mockResolvedValue([12]);

        const available = await service.findAvailableMiracles('userId');

        expect(available.map((m) => m.cost)).toEqual([0, 0, 0]);
    });

    it('rejects a character without Invocazione', async () => {
        mockCharactersRepo.findTalentSpecializationIds.mockResolvedValue([11]);

        await expect(service.findAvailableMiracles('userId')).rejects.toThrow(
            InvocationMissingError,
        );
    });
});

describe('addMiracle', () => {
    beforeEach(() => {
        mockCharactersRepo.findTalentSpecializationIds.mockResolvedValue([12]);
    });

    it('adds a miracle of the cult', async () => {
        mockFaithRepo.findMiracle.mockResolvedValue(comet);

        await service.addMiracle('userId', comet.id);

        expect(mockCharacterMiraclesRepo.add).toHaveBeenCalledWith(
            10,
            comet.id,
        );
    });

    it('rejects an unknown miracle', async () => {
        mockFaithRepo.findMiracle.mockResolvedValue(undefined);

        await expect(service.addMiracle('userId', 99)).rejects.toThrow(
            MiracleNotFoundError,
        );
    });

    it('rejects a character without Invocazione', async () => {
        mockCharactersRepo.findTalentSpecializationIds.mockResolvedValue([11]);
        mockFaithRepo.findMiracle.mockResolvedValue(comet);

        await expect(service.addMiracle('userId', comet.id)).rejects.toThrow(
            InvocationMissingError,
        );
    });

    it('rejects a miracle of another cult', async () => {
        mockFaithRepo.findMiracle.mockResolvedValue(frost);

        await expect(service.addMiracle('userId', frost.id)).rejects.toThrow(
            MiracleOfAnotherCultError,
        );
        expect(mockCharacterMiraclesRepo.add).not.toHaveBeenCalled();
    });

    it('rejects a miracle already picked', async () => {
        mockFaithRepo.findMiracle.mockResolvedValue(comet);
        mockCharacterMiraclesRepo.findMiracleIds.mockResolvedValue([comet.id]);

        await expect(service.addMiracle('userId', comet.id)).rejects.toThrow(
            MiracleAlreadyOwnedError,
        );
    });
});

describe('removeMiracle', () => {
    it('removes a miracle picked', async () => {
        mockCharacterMiraclesRepo.findMiracleIds.mockResolvedValue([comet.id]);

        await service.removeMiracle('userId', comet.id);

        expect(mockCharacterMiraclesRepo.remove).toHaveBeenCalledWith(
            10,
            comet.id,
        );
    });

    it('rejects a miracle the character does not have', async () => {
        await expect(service.removeMiracle('userId', comet.id)).rejects.toThrow(
            CharacterMiracleNotFoundError,
        );
    });
});
