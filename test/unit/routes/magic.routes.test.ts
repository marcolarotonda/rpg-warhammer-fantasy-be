import {
    CharacterSpellNotFoundError,
    SpellAlreadyKnownError,
    SpellNotAccessibleError,
    SpellNotFoundError,
} from '@/errors/magic.errors.js';
import magicRoutes from '@/routes/magic.routes.js';
import type { FastifyInstance } from 'fastify';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { initApp } from '../utils/unit.test.utils.js';

let app: FastifyInstance;

const mockMagicService = {
    findForCharacter: vi.fn(),
    findAvailableSpells: vi.fn(),
    addSpell: vi.fn(),
    removeSpell: vi.fn(),
};

beforeAll(async () => {
    app = initApp({ magicService: mockMagicService }, magicRoutes);
    await app.ready();
});

beforeEach(() => {
    vi.clearAllMocks();
});

describe('GET /characters/spells/available', () => {
    it('200 with the spells, their lore and cost', async () => {
        const spell = {
            id: 4,
            name: 'Lancia d’Ambra',
            cn: 8,
            range: 'Bonus Volontà metri',
            targets: 'Speciale',
            duration: 'Istantanea',
            description: 'Una lancia',
            kind: 'lore',
            lore: 'Sapere delle Bestie',
            cost: 100,
        };
        mockMagicService.findAvailableSpells.mockResolvedValue([spell]);

        const response = await app.inject({
            method: 'GET',
            url: '/characters/spells/available',
        });

        expect(response.statusCode).toBe(200);
        expect(response.json()).toEqual([spell]);
        expect(mockMagicService.findAvailableSpells).toHaveBeenCalledWith(
            'userId',
        );
    });
});

describe('POST /characters/spells', () => {
    function add(payload: object) {
        return app.inject({
            method: 'POST',
            url: '/characters/spells',
            payload,
        });
    }

    it('201 memorizing a spell', async () => {
        mockMagicService.addSpell.mockResolvedValue(undefined);

        const response = await add({ spellId: 4 });

        expect(response.statusCode).toBe(201);
        expect(mockMagicService.addSpell).toHaveBeenCalledWith('userId', 4);
    });

    it.each([
        ['a missing id', {}],
        ['an id of 0', { spellId: 0 }],
    ])('400 with %s', async (_case, body) => {
        const response = await add(body);

        expect(response.statusCode).toBe(400);
        expect(mockMagicService.addSpell).not.toHaveBeenCalled();
    });

    it.each([
        [400, new SpellNotAccessibleError(4)],
        [404, new SpellNotFoundError(4)],
        [409, new SpellAlreadyKnownError(4)],
    ])('%i when the service throws', async (status, error) => {
        mockMagicService.addSpell.mockRejectedValue(error);

        const response = await add({ spellId: 4 });

        expect(response.statusCode).toBe(status);
    });
});

describe('DELETE /characters/spells/:spellId', () => {
    it('200', async () => {
        mockMagicService.removeSpell.mockResolvedValue(undefined);

        const response = await app.inject({
            method: 'DELETE',
            url: '/characters/spells/4',
        });

        expect(response.statusCode).toBe(200);
        expect(mockMagicService.removeSpell).toHaveBeenCalledWith('userId', 4);
    });

    it('404 when the character does not know it', async () => {
        mockMagicService.removeSpell.mockRejectedValue(
            new CharacterSpellNotFoundError(4),
        );

        const response = await app.inject({
            method: 'DELETE',
            url: '/characters/spells/4',
        });

        expect(response.statusCode).toBe(404);
    });
});
