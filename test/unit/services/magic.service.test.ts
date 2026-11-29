import {
    CharacterSpellNotFoundError,
    SpellAlreadyKnownError,
    SpellNotAccessibleError,
    SpellNotFoundError,
} from '@/errors/magic.errors.js';
import type { CharacterSpellsRepo } from '@/repository/character-spells.repo.js';
import type { CharactersRepo } from '@/repository/characters.repo.js';
import type { MagicRepo } from '@/repository/magic.repo.js';
import type { UsersRepo } from '@/repository/users.repo.js';
import {
    createMagicService,
    loreSpellCost,
    pettySpellCost,
} from '@/service/magic.service.js';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mockUsersRepo = { findByUserId: vi.fn() };
const mockCharactersRepo = {
    findActiveId: vi.fn(),
    findTalentSpecializationIds: vi.fn(),
    findPools: vi.fn(),
};
const mockMagicRepo = {
    findPettyMagicSpecializationId: vi.fn(),
    findLoresBySpecializations: vi.fn(),
    findAccessibleSpells: vi.fn(),
    findSpell: vi.fn(),
};
const mockCharacterSpellsRepo = {
    findSpellIds: vi.fn(),
    add: vi.fn(),
    remove: vi.fn(),
};

const service = createMagicService(
    mockUsersRepo as unknown as UsersRepo,
    mockCharactersRepo as unknown as CharactersRepo,
    mockMagicRepo as unknown as MagicRepo,
    mockCharacterSpellsRepo as unknown as CharacterSpellsRepo,
);

/** Magia Minore is specialization 1; Magia Arcana (Bestie) 2, (Fuoco) 3. */
const PETTY = 1;
const beasts = {
    id: 20,
    name: 'Sapere delle Bestie',
    specializationId: 2,
    description: 'Spaventoso',
    ingredients: 'Pelli',
    wind: { id: 70, name: 'Ghur' },
};
const fire = {
    ...beasts,
    id: 30,
    name: 'Sapere del Fuoco',
    specializationId: 3,
};

function spell(
    id: number,
    name: string,
    kind: 'minor' | 'arcane' | 'lore',
    loreId: number | null = null,
) {
    return {
        id,
        kind,
        loreId,
        name,
        cn: kind === 'minor' ? 0 : 4,
        range: 'Tocco',
        targets: '1',
        duration: 'Istantanea',
        description: `${name} description`,
    };
}

const sleep = spell(1, 'Sonno', 'minor');
const light = spell(2, 'Luce', 'minor');
const bolt = spell(3, 'Strale', 'arcane');
const spear = spell(4, 'Lancia d’Ambra', 'lore', beasts.id);
const flames = spell(5, 'Muro di Fuoco', 'lore', fire.id);
const CATALOGUE = [sleep, light, bolt, spear, flames];

/** The spell as the service returns it: without kind and lore. */
function toSpell(s: ReturnType<typeof spell>) {
    const { id, name, cn, range, targets, duration, description } = s;
    return { id, name, cn, range, targets, duration, description };
}

/** Volontà and Intelligenza as value + advances, so that the bonuses are 3 and 2. */
function pools({
    willpower = 30,
    intelligence = 20,
    talents = [] as string[],
} = {}) {
    return {
        characteristics: [
            {
                value: willpower,
                advancement: 0,
                characteristic: { name: 'Volontà' },
            },
            {
                value: intelligence,
                advancement: 0,
                characteristic: { name: 'Intelligenza' },
            },
        ],
        talents: talents.map((name) => ({
            advancement: 1,
            specialization: { talent: { name } },
        })),
    };
}

beforeEach(() => {
    vi.resetAllMocks();
    mockUsersRepo.findByUserId.mockResolvedValue({ id: 1 });
    mockCharactersRepo.findActiveId.mockResolvedValue(10);
    mockMagicRepo.findPettyMagicSpecializationId.mockResolvedValue(PETTY);
    mockMagicRepo.findLoresBySpecializations.mockImplementation(
        async (ids: number[]) =>
            [beasts, fire].filter((l) => ids.includes(l.specializationId)),
    );
    // as the repo: petty with Magia Minore, arcane and the lores' with any lore
    mockMagicRepo.findAccessibleSpells.mockImplementation(
        async ({ petty, loreIds }: { petty: boolean; loreIds: number[] }) =>
            CATALOGUE.filter(
                (s) =>
                    (petty && s.kind === 'minor') ||
                    (loreIds.length > 0 && s.kind === 'arcane') ||
                    (s.loreId !== null && loreIds.includes(s.loreId)),
            ),
    );
    mockCharacterSpellsRepo.findSpellIds.mockResolvedValue([]);
    mockCharactersRepo.findPools.mockResolvedValue(pools());
});

describe('costs', () => {
    it('makes the first WPB petty spells free, then 50 XP, 100 XP...', () => {
        expect([0, 1, 2, 3, 5, 6, 9].map((n) => pettySpellCost(n, 3))).toEqual([
            0, 0, 0, 50, 50, 100, 150,
        ]);
    });

    it('costs 100 XP up to IntB lore spells, then 200 XP...', () => {
        expect([0, 1, 2, 3, 4].map((n) => loreSpellCost(n, 2))).toEqual([
            100, 100, 200, 200, 300,
        ]);
    });

    it('steps by at least 1 with a bonus of 0', () => {
        expect(pettySpellCost(2, 0)).toBe(100);
        expect(loreSpellCost(2, 0)).toBe(300);
    });
});

describe('findForCharacter', () => {
    it('is null without Magia Minore and lores', async () => {
        expect(await service.findForCharacter(10, [7, 8])).toBeNull();
    });

    it('gives only the petty spells memorized with Magia Minore', async () => {
        mockCharacterSpellsRepo.findSpellIds.mockResolvedValue([sleep.id]);

        const magic = await service.findForCharacter(10, [PETTY]);

        expect(magic).toEqual({
            minor: [toSpell(sleep)],
            arcane: null,
            lores: [],
        });
    });

    it('groups the spells memorized as the lores give access to them', async () => {
        mockCharacterSpellsRepo.findSpellIds.mockResolvedValue([
            bolt.id,
            spear.id,
            // stored but of a lore the character has not: hidden
            flames.id,
        ]);

        const magic = await service.findForCharacter(10, [
            beasts.specializationId,
        ]);

        expect(magic).toEqual({
            minor: null,
            arcane: [toSpell(bolt)],
            lores: [
                {
                    id: beasts.id,
                    name: beasts.name,
                    description: beasts.description,
                    ingredients: beasts.ingredients,
                    wind: { specializationId: 70, name: 'Ghur' },
                    spells: [toSpell(spear)],
                },
            ],
        });
    });
});

describe('findAvailableSpells', () => {
    beforeEach(() => {
        mockCharactersRepo.findTalentSpecializationIds.mockResolvedValue([
            PETTY,
            beasts.specializationId,
        ]);
    });

    it('lists the spells not memorized, with their kind, lore and cost', async () => {
        mockCharacterSpellsRepo.findSpellIds.mockResolvedValue([sleep.id]);

        const available = await service.findAvailableSpells('userId');

        expect(available).toEqual([
            { ...toSpell(light), kind: 'minor', lore: null, cost: 0 },
            { ...toSpell(bolt), kind: 'arcane', lore: null, cost: 100 },
            { ...toSpell(spear), kind: 'lore', lore: beasts.name, cost: 100 },
        ]);
    });

    it('counts petty spells apart from arcane and lore ones', async () => {
        // WPB 1, IntB 1: one petty and one lore spell known
        mockCharactersRepo.findPools.mockResolvedValue(
            pools({ willpower: 10, intelligence: 10 }),
        );
        mockCharacterSpellsRepo.findSpellIds.mockResolvedValue([
            sleep.id,
            spear.id,
        ]);

        const available = await service.findAvailableSpells('userId');

        expect(available.map((s) => [s.name, s.cost])).toEqual([
            ['Luce', 50],
            ['Strale', 200],
        ]);
    });

    it('counts the +5 talents in the bonuses', async () => {
        // Intelligenza 15 + Buon Senso 5: IntB 2, one lore spell known
        mockCharactersRepo.findPools.mockResolvedValue(
            pools({ intelligence: 15, talents: ['Buon Senso'] }),
        );
        mockCharacterSpellsRepo.findSpellIds.mockResolvedValue([spear.id]);

        const available = await service.findAvailableSpells('userId');

        expect(available.find((s) => s.name === 'Strale')?.cost).toBe(100);
    });
});

describe('addSpell', () => {
    beforeEach(() => {
        mockCharactersRepo.findTalentSpecializationIds.mockResolvedValue([
            beasts.specializationId,
        ]);
    });

    it('memorizes a spell of the character’s lore', async () => {
        mockMagicRepo.findSpell.mockResolvedValue(spear);

        await service.addSpell('userId', spear.id);

        expect(mockCharacterSpellsRepo.add).toHaveBeenCalledWith(10, spear.id);
    });

    it('rejects an unknown spell', async () => {
        mockMagicRepo.findSpell.mockResolvedValue(undefined);

        await expect(service.addSpell('userId', 99)).rejects.toThrow(
            SpellNotFoundError,
        );
    });

    it.each([
        ['of another lore', flames],
        ['petty without Magia Minore', sleep],
    ])('rejects a spell %s', async (_case, target) => {
        mockMagicRepo.findSpell.mockResolvedValue(target);

        await expect(service.addSpell('userId', target.id)).rejects.toThrow(
            SpellNotAccessibleError,
        );
        expect(mockCharacterSpellsRepo.add).not.toHaveBeenCalled();
    });

    it('rejects a spell already memorized', async () => {
        mockMagicRepo.findSpell.mockResolvedValue(spear);
        mockCharacterSpellsRepo.findSpellIds.mockResolvedValue([spear.id]);

        await expect(service.addSpell('userId', spear.id)).rejects.toThrow(
            SpellAlreadyKnownError,
        );
    });
});

describe('removeSpell', () => {
    it('removes a spell memorized', async () => {
        mockCharacterSpellsRepo.findSpellIds.mockResolvedValue([spear.id]);

        await service.removeSpell('userId', spear.id);

        expect(mockCharacterSpellsRepo.remove).toHaveBeenCalledWith(
            10,
            spear.id,
        );
    });

    it('rejects a spell the character does not know', async () => {
        await expect(service.removeSpell('userId', spear.id)).rejects.toThrow(
            CharacterSpellNotFoundError,
        );
    });
});
