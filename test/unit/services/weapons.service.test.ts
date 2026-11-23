import { ActiveCharacterNotFoundError } from '@/errors/characters.errors.js';
import {
    CharacterWeaponNotFoundError,
    InvalidWeaponError,
    WeaponNotFoundError,
} from '@/errors/equipment.errors.js';
import type { CharacterWeaponsRepo } from '@/repository/character-weapons.repo.js';
import type { CharactersRepo } from '@/repository/characters.repo.js';
import type { UsersRepo } from '@/repository/users.repo.js';
import type { WeaponsRepo } from '@/repository/weapons.repo.js';
import { createWeaponsService } from '@/service/weapons.service.js';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mockUsersRepo = { findByUserId: vi.fn() };
const mockCharactersRepo = { findActiveId: vi.fn() };
const mockWeaponsRepo = {
    findAll: vi.fn(),
    findById: vi.fn(),
    findWeaponQualities: vi.fn(),
    findQualitiesByIds: vi.fn(),
};
const mockCharacterWeaponsRepo = {
    find: vi.fn(),
    add: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
};

const service = createWeaponsService(
    mockUsersRepo as unknown as UsersRepo,
    mockCharactersRepo as unknown as CharactersRepo,
    mockWeaponsRepo as unknown as WeaponsRepo,
    mockCharacterWeaponsRepo as unknown as CharacterWeaponsRepo,
);

const quality = (
    id: number,
    name: string,
    graded = false,
    appliesTo = 'weapon',
) => ({
    id,
    name,
    kind: 'quality' as const,
    graded,
    appliesTo,
    description: `${name}…`,
});

const QUALITIES = [
    quality(1, 'Difensiva'),
    quality(2, 'Scudo', true),
    quality(3, 'Durevole', true, 'any'),
    quality(4, 'Flessibile', false, 'armour'),
];

const catalogueShield = {
    id: 9,
    name: 'Scudo',
    group: 'Armi Base',
    kind: 'melee' as const,
    twoHanded: false,
    reach: 'Molto Corta' as const,
    range: null,
    damage: 2,
    damageAddsSb: true,
    encumbrance: 1,
    priceGold: 2,
    priceSilver: null,
    priceCopper: null,
    availability: 'Comune',
    notes: null,
    qualities: [
        { id: 30, weaponId: 9, qualityId: 2, grade: 2, quality: QUALITIES[1]! },
        {
            id: 31,
            weaponId: 9,
            qualityId: 1,
            grade: null,
            quality: QUALITIES[0]!,
        },
    ],
};

const storedWeapon = {
    id: 5,
    characterId: 10,
    weaponId: 9,
    name: 'Scudo',
    group: 'Armi Base',
    kind: 'melee' as const,
    twoHanded: false,
    reach: 'Molto Corta' as const,
    range: null,
    damage: 2,
    damageAddsSb: true,
    priceGold: 2,
    priceSilver: null,
    priceCopper: null,
    notes: null,
};

beforeEach(() => {
    vi.clearAllMocks();
    mockUsersRepo.findByUserId.mockResolvedValue({ id: 1 });
    mockCharactersRepo.findActiveId.mockResolvedValue(10);
    mockWeaponsRepo.findQualitiesByIds.mockImplementation(
        async (ids: number[]) => QUALITIES.filter((q) => ids.includes(q.id)),
    );
    mockCharacterWeaponsRepo.add.mockResolvedValue(5);
    mockCharacterWeaponsRepo.find.mockResolvedValue(storedWeapon);
});

describe('findCatalogue', () => {
    it('maps the qualities with their grade and description', async () => {
        mockWeaponsRepo.findAll.mockResolvedValue([catalogueShield]);

        const [weapon] = await service.findCatalogue();

        expect(weapon).toMatchObject({ id: 9, name: 'Scudo', encumbrance: 1 });
        expect(weapon?.qualities).toEqual([
            {
                id: 2,
                name: 'Scudo',
                kind: 'quality',
                graded: true,
                grade: 2,
                description: 'Scudo…',
            },
            {
                id: 1,
                name: 'Difensiva',
                kind: 'quality',
                graded: false,
                grade: null,
                description: 'Difensiva…',
            },
        ]);
    });
});

describe('addFromCatalogue', () => {
    it('copies values and qualities, recording the origin', async () => {
        mockWeaponsRepo.findById.mockResolvedValue(catalogueShield);

        const result = await service.addFromCatalogue('userId', 9);

        expect(result).toEqual({ id: 5 });
        expect(mockCharacterWeaponsRepo.add).toHaveBeenCalledWith(
            10,
            9,
            {
                name: 'Scudo',
                group: 'Armi Base',
                kind: 'melee',
                twoHanded: false,
                reach: 'Molto Corta',
                range: null,
                damage: 2,
                damageAddsSb: true,
                priceGold: 2,
                priceSilver: null,
                priceCopper: null,
                notes: null,
            },
            [
                { qualityId: 2, grade: 2 },
                { qualityId: 1, grade: null },
            ],
        );
    });

    it('throws for an unknown catalogue weapon', async () => {
        mockWeaponsRepo.findById.mockResolvedValue(undefined);

        await expect(service.addFromCatalogue('userId', 99)).rejects.toThrow(
            WeaponNotFoundError,
        );
    });

    it('throws when the user has no active character', async () => {
        mockCharactersRepo.findActiveId.mockResolvedValue(undefined);

        await expect(service.addFromCatalogue('userId', 9)).rejects.toThrow(
            ActiveCharacterNotFoundError,
        );
    });
});

describe('addCustom', () => {
    const base = {
        name: ' Spada ',
        group: ' Armi Base ',
        kind: 'melee' as const,
    };

    it('trims, fills the defaults and adds no origin', async () => {
        await service.addCustom('userId', {
            ...base,
            range: null,
            notes: '  ',
            qualities: [{ qualityId: 3, grade: 1 }, { qualityId: 1 }],
        });

        expect(mockCharacterWeaponsRepo.add).toHaveBeenCalledWith(
            10,
            null,
            {
                name: 'Spada',
                group: 'Armi Base',
                kind: 'melee',
                twoHanded: false,
                reach: null,
                range: null,
                damage: null,
                damageAddsSb: false,
                priceGold: null,
                priceSilver: null,
                priceCopper: null,
                notes: null,
            },
            [
                { qualityId: 3, grade: 1 },
                { qualityId: 1, grade: null },
            ],
        );
    });

    it.each([
        ['a melee weapon with a range', { ...base, range: '50' }],
        [
            'a ranged weapon with a reach',
            { ...base, kind: 'ranged' as const, reach: 'Media' as const },
        ],
        ['an unknown quality', { ...base, qualities: [{ qualityId: 99 }] }],
        ['an armour quality', { ...base, qualities: [{ qualityId: 4 }] }],
        [
            'a repeated quality',
            { ...base, qualities: [{ qualityId: 1 }, { qualityId: 1 }] },
        ],
        [
            'a graded quality without grade',
            { ...base, qualities: [{ qualityId: 2 }] },
        ],
        [
            'a grade on an ungraded quality',
            { ...base, qualities: [{ qualityId: 1, grade: 2 }] },
        ],
    ])('rejects %s', async (_, input) => {
        await expect(service.addCustom('userId', input)).rejects.toThrow(
            InvalidWeaponError,
        );
        expect(mockCharacterWeaponsRepo.add).not.toHaveBeenCalled();
    });
});

describe('update', () => {
    it('updates the values, leaving the qualities alone when not given', async () => {
        await service.update('userId', 5, { damage: 1, priceGold: null });

        expect(mockCharacterWeaponsRepo.update).toHaveBeenCalledWith(
            10,
            5,
            { damage: 1, priceGold: null, range: null },
            undefined,
        );
    });

    it('replaces the qualities when given', async () => {
        await service.update('userId', 5, {
            qualities: [{ qualityId: 3, grade: 2 }],
        });

        expect(mockCharacterWeaponsRepo.update).toHaveBeenCalledWith(
            10,
            5,
            { range: null },
            [{ qualityId: 3, grade: 2 }],
        );
    });

    it('marks it wielded', async () => {
        await service.update('userId', 5, { wielded: true });

        expect(mockCharacterWeaponsRepo.update).toHaveBeenCalledWith(
            10,
            5,
            { wielded: true, range: null },
            undefined,
        );
    });

    it('turning it ranged clears the reach', async () => {
        await service.update('userId', 5, { kind: 'ranged', range: 'BF×2' });

        expect(mockCharacterWeaponsRepo.update).toHaveBeenCalledWith(
            10,
            5,
            { kind: 'ranged', range: 'BF×2', reach: null },
            undefined,
        );
    });

    it('rejects a range on a melee weapon', async () => {
        await expect(
            service.update('userId', 5, { range: '50' }),
        ).rejects.toThrow(InvalidWeaponError);
    });

    it('rejects turning it ranged while setting a reach', async () => {
        await expect(
            service.update('userId', 5, { kind: 'ranged', reach: 'Media' }),
        ).rejects.toThrow(InvalidWeaponError);
    });

    it('rejects a weapon of another character', async () => {
        mockCharacterWeaponsRepo.find.mockResolvedValue(undefined);

        await expect(
            service.update('userId', 99, { damage: 1 }),
        ).rejects.toThrow(CharacterWeaponNotFoundError);
        expect(mockCharacterWeaponsRepo.update).not.toHaveBeenCalled();
    });

    it('rejects an empty update', async () => {
        await expect(service.update('userId', 5, {})).rejects.toThrow(
            InvalidWeaponError,
        );
    });
});

describe('remove', () => {
    it('removes an owned weapon', async () => {
        await service.remove('userId', 5);

        expect(mockCharacterWeaponsRepo.remove).toHaveBeenCalledWith(10, 5);
    });

    it('rejects a weapon of another character', async () => {
        mockCharacterWeaponsRepo.find.mockResolvedValue(undefined);

        await expect(service.remove('userId', 99)).rejects.toThrow(
            CharacterWeaponNotFoundError,
        );
        expect(mockCharacterWeaponsRepo.remove).not.toHaveBeenCalled();
    });
});
