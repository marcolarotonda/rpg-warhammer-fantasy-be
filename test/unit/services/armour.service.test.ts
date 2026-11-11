import { InvalidArmourError } from '@/errors/equipment.errors.js';
import type { ArmourRepo } from '@/repository/armour.repo.js';
import type { CharacterArmourRepo } from '@/repository/character-armour.repo.js';
import type { CharactersRepo } from '@/repository/characters.repo.js';
import type { UsersRepo } from '@/repository/users.repo.js';
import { createArmourService } from '@/service/armour.service.js';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mockArmourRepo = {
    findAll: vi.fn(),
    findById: vi.fn(),
    findArmourQualities: vi.fn(),
    findQualitiesByIds: vi.fn(),
};
const mockCharacterArmourRepo = {
    find: vi.fn(),
    add: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
};

const service = createArmourService(
    {
        findByUserId: vi.fn().mockResolvedValue({ id: 1 }),
    } as unknown as UsersRepo,
    {
        findActiveId: vi.fn().mockResolvedValue(10),
    } as unknown as CharactersRepo,
    mockArmourRepo as unknown as ArmourRepo,
    mockCharacterArmourRepo as unknown as CharacterArmourRepo,
);

const QUALITIES = [
    {
        id: 1,
        name: 'Flessibile',
        kind: 'quality',
        graded: false,
        appliesTo: 'armour',
        description: 'F',
    },
    {
        id: 2,
        name: 'Durevole',
        kind: 'quality',
        graded: true,
        appliesTo: 'any',
        description: 'D',
    },
    {
        id: 3,
        name: 'Difensiva',
        kind: 'quality',
        graded: false,
        appliesTo: 'weapon',
        description: 'Di',
    },
];

const stored = {
    id: 5,
    characterId: 10,
    armourId: 1,
    name: 'Usbergo',
    group: 'Maglia',
    coversHead: false,
    coversArms: true,
    coversBody: true,
    coversLegs: false,
    ap: 2,
    penalty: null,
    priceGold: 3,
    priceSilver: null,
    priceCopper: null,
    notes: null,
};

beforeEach(() => {
    vi.clearAllMocks();
    mockArmourRepo.findQualitiesByIds.mockImplementation(
        async (ids: number[]) => QUALITIES.filter((q) => ids.includes(q.id)),
    );
    mockCharacterArmourRepo.add.mockResolvedValue(5);
    mockCharacterArmourRepo.find.mockResolvedValue(stored);
});

describe('addFromCatalogue', () => {
    it('copies values and qualities, recording the origin', async () => {
        mockArmourRepo.findById.mockResolvedValue({
            ...stored,
            id: 1,
            encumbrance: 3,
            availability: 'Comune',
            qualities: [{ qualityId: 1, grade: null, quality: QUALITIES[0] }],
        });

        await service.addFromCatalogue('userId', 1);

        expect(mockCharacterArmourRepo.add).toHaveBeenCalledWith(
            10,
            1,
            expect.objectContaining({
                name: 'Usbergo',
                coversArms: true,
                ap: 2,
            }),
            [{ qualityId: 1, grade: null }],
        );
    });
});

describe('addCustom', () => {
    const base = {
        name: ' Corazza ',
        group: ' Piastre ',
        coversBody: true,
        ap: 3,
    };

    it('trims and fills the defaults', async () => {
        await service.addCustom('userId', {
            ...base,
            penalty: ' ',
            qualities: [{ qualityId: 2, grade: 1 }],
        });

        expect(mockCharacterArmourRepo.add).toHaveBeenCalledWith(
            10,
            null,
            {
                name: 'Corazza',
                group: 'Piastre',
                coversHead: false,
                coversArms: false,
                coversBody: true,
                coversLegs: false,
                ap: 3,
                penalty: null,
                priceGold: null,
                priceSilver: null,
                priceCopper: null,
                notes: null,
            },
            [{ qualityId: 2, grade: 1 }],
        );
    });

    it.each([
        ['no location', { ...base, coversBody: false }],
        ['a weapon quality', { ...base, qualities: [{ qualityId: 3 }] }],
        [
            'a graded quality without grade',
            { ...base, qualities: [{ qualityId: 2 }] },
        ],
    ])('rejects %s', async (_, input) => {
        await expect(service.addCustom('userId', input)).rejects.toThrow(
            InvalidArmourError,
        );
        expect(mockCharacterArmourRepo.add).not.toHaveBeenCalled();
    });
});

describe('update', () => {
    it('updates the values', async () => {
        await service.update('userId', 5, { ap: 1, coversHead: true });

        expect(mockCharacterArmourRepo.update).toHaveBeenCalledWith(
            10,
            5,
            { ap: 1, coversHead: true },
            undefined,
        );
    });

    it('marks it worn', async () => {
        await service.update('userId', 5, { worn: true });

        expect(mockCharacterArmourRepo.update).toHaveBeenCalledWith(
            10,
            5,
            { worn: true },
            undefined,
        );
    });

    it('rejects removing the last locations', async () => {
        await expect(
            service.update('userId', 5, {
                coversArms: false,
                coversBody: false,
            }),
        ).rejects.toThrow(InvalidArmourError);
    });

    it('rejects an empty update', async () => {
        await expect(service.update('userId', 5, {})).rejects.toThrow(
            InvalidArmourError,
        );
    });
});
