import type { Db } from '@/db/db.js';
import { InitiativeCharacteristicMissingError } from '@/errors/characters.errors.js';
import { createInitiativeEventsService } from '@/service/initiative-events.service.js';
import { createInitiativeService } from '@/service/initiative.service.js';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const tx = { tx: true } as unknown as Db;

const mockDb = {
    transaction: vi.fn(),
};

const mockInitiativeRepo = {
    findAll: vi.fn(),
    insert: vi.fn(),
    deleteAll: vi.fn(),
    update: vi.fn(),
};

const mockCharactersRepo = {
    findAllActiveWithCharacteristics: vi.fn(),
};

const mockEventsService = {
    emitChange: vi.fn(),
    onChange: vi.fn(),
};

/** The random draws of the initiative dice, used in order. */
let draws: number[] = [];

const service = createInitiativeService(
    mockDb as unknown as Db,
    mockInitiativeRepo,
    mockCharactersRepo as never,
    mockEventsService,
    () => {
        const draw = draws.shift();
        if (draw === undefined) throw new Error('unexpected roll');
        return draw;
    },
);

function stored(
    id: number,
    combatant: string,
    value: number,
    agility: number,
    order: number,
) {
    return { id, combatant, value, agility, order };
}

function character(
    name: string,
    initiative: number,
    agility: number,
    talents: { name: string; advancement: number }[] = [],
) {
    return {
        name,
        talents: talents.map(({ name, advancement }) => ({
            advancement,
            specialization: { talent: { name } },
        })),
        characteristics: [
            {
                characteristic: { name: 'Iniziativa' },
                value: initiative - 1,
                advancement: 1,
            },
            {
                characteristic: { name: 'Agilità' },
                value: agility,
                advancement: 0,
            },
        ],
    };
}

beforeEach(() => {
    vi.resetAllMocks();
    draws = [];
    mockDb.transaction.mockImplementation(
        async (fn: (t: Db) => Promise<unknown>) => await fn(tx),
    );
    mockInitiativeRepo.findAll.mockResolvedValue([]);
});

describe('retrieve', () => {
    it('returns the stored items without agility', async () => {
        mockInitiativeRepo.findAll.mockResolvedValue([
            stored(1, 'Otto', 9, 30, 0),
        ]);

        const result = await service.retrieve();

        expect(result).toEqual([
            { id: 1, combatant: 'Otto', value: 9, order: 0 },
        ]);
        expect(mockInitiativeRepo.findAll).toHaveBeenCalledWith(mockDb);
        expect(mockEventsService.emitChange).not.toHaveBeenCalled();
    });
});

describe('calculate', () => {
    it('replaces the order with the active characters, sorted', async () => {
        mockCharactersRepo.findAllActiveWithCharacteristics.mockResolvedValue([
            character('Perdita', 33, 40),
            character('Tollich', 38, 30),
        ]);
        mockInitiativeRepo.findAll.mockResolvedValue([
            stored(5, 'Tollich', 38, 30, 0),
            stored(6, 'Perdita', 33, 40, 1),
        ]);

        const result = await service.calculate();

        expect(mockInitiativeRepo.deleteAll).toHaveBeenCalledWith(tx);
        expect(mockInitiativeRepo.insert).toHaveBeenCalledWith(
            [
                { combatant: 'Tollich', value: 38, agility: 30, order: 0 },
                { combatant: 'Perdita', value: 33, agility: 40, order: 1 },
            ],
            tx,
        );
        expect(mockInitiativeRepo.findAll).toHaveBeenCalledWith(tx);
        expect(result.map((i) => i.combatant)).toEqual(['Tollich', 'Perdita']);
        expect(mockEventsService.emitChange).toHaveBeenCalledOnce();
    });

    it('adds 10 per advance of Riflessi da Combattimento', async () => {
        mockCharactersRepo.findAllActiveWithCharacteristics.mockResolvedValue([
            character('Perdita', 33, 40, [
                { name: 'Riflessi da Combattimento', advancement: 2 },
                { name: 'Gagliardo', advancement: 1 },
            ]),
            character('Tollich', 38, 30),
        ]);

        await service.calculate();

        expect(mockInitiativeRepo.insert).toHaveBeenCalledWith(
            [
                { combatant: 'Perdita', value: 53, agility: 40, order: 0 },
                { combatant: 'Tollich', value: 38, agility: 30, order: 1 },
            ],
            tx,
        );
    });

    it('adds 5 to Iniziativa for Acuto and to Agilità for Riflessi Fulminei', async () => {
        mockCharactersRepo.findAllActiveWithCharacteristics.mockResolvedValue([
            character('Perdita', 33, 30, [
                { name: 'Acuto', advancement: 1 },
                { name: 'Riflessi Fulminei', advancement: 1 },
            ]),
            character('Tollich', 38, 30),
        ]);

        await service.calculate();

        // tied on 38: Perdita goes first on agility 35
        expect(mockInitiativeRepo.insert).toHaveBeenCalledWith(
            [
                { combatant: 'Perdita', value: 38, agility: 35, order: 0 },
                { combatant: 'Tollich', value: 38, agility: 30, order: 1 },
            ],
            tx,
        );
    });

    it('throws when a characteristic is missing', async () => {
        mockCharactersRepo.findAllActiveWithCharacteristics.mockResolvedValue([
            { name: 'Perdita', characteristics: [], talents: [] },
        ]);

        await expect(service.calculate()).rejects.toThrow(
            InitiativeCharacteristicMissingError,
        );
        expect(mockDb.transaction).not.toHaveBeenCalled();
        expect(mockEventsService.emitChange).not.toHaveBeenCalled();
    });
});

describe('add', () => {
    it('adds a single NPC with its own name', async () => {
        mockInitiativeRepo.findAll.mockResolvedValueOnce([
            stored(1, 'Tollich', 38, 30, 0),
        ]);

        await service.add({ name: 'Cultista', initiative: 40, agility: 20 });

        expect(mockInitiativeRepo.insert).toHaveBeenCalledWith(
            [
                { combatant: 'Cultista', value: 40, agility: 20, order: 0 },
                { combatant: 'Tollich', value: 38, agility: 30, order: 1 },
            ],
            tx,
        );
        expect(mockEventsService.emitChange).toHaveBeenCalledOnce();
    });

    it('numbers the NPCs when more than one', async () => {
        // Agility tests: Cultista 1 rolls 72 (-4 SL), Cultista 2 rolls 15 (+2 SL)
        draws = [0.71, 0.21, 0.11, 0.51];

        await service.add({
            name: 'Cultista',
            initiative: 35,
            agility: 30,
            quantity: 2,
        });

        expect(
            mockInitiativeRepo.insert.mock.calls[0]![0].map(
                (i: { combatant: string }) => i.combatant,
            ),
        ).toEqual(['Cultista 2', 'Cultista 1']);
        expect(draws).toEqual([]);
    });

    it('keeps the order of existing combatants tied among themselves', async () => {
        mockInitiativeRepo.findAll.mockResolvedValueOnce([
            stored(1, 'Franz', 30, 30, 0),
            stored(2, 'Otto', 30, 30, 1),
        ]);

        await service.add({ name: 'Cultista', initiative: 40, agility: 20 });

        expect(
            mockInitiativeRepo.insert.mock.calls[0]![0].map(
                (i: { combatant: string }) => i.combatant,
            ),
        ).toEqual(['Cultista', 'Franz', 'Otto']);
    });
});

describe('update', () => {
    const items = () => [
        stored(1, 'Tollich', 38, 30, 0),
        stored(2, 'Perdita', 33, 40, 1),
        stored(3, 'Salundra', 20, 45, 2),
    ];

    beforeEach(() => {
        mockInitiativeRepo.findAll.mockResolvedValue(items());
    });

    it('does nothing for an unknown item, but still notifies', async () => {
        await service.update(99, { name: 'X', value: 1, order: 0 });

        expect(mockInitiativeRepo.update).not.toHaveBeenCalled();
        expect(mockEventsService.emitChange).toHaveBeenCalledOnce();
    });

    it('renames an item in place', async () => {
        await service.update(2, { name: 'Perdy' });

        expect(mockInitiativeRepo.update).toHaveBeenCalledOnce();
        expect(mockInitiativeRepo.update).toHaveBeenCalledWith(
            2,
            { combatant: 'Perdy' },
            tx,
        );
        expect(mockEventsService.emitChange).toHaveBeenCalledOnce();
    });

    it('writes nothing for an empty update', async () => {
        await service.update(2, {});

        expect(mockInitiativeRepo.update).not.toHaveBeenCalled();
        expect(mockEventsService.emitChange).toHaveBeenCalledOnce();
    });

    it('moves an item and saves only the changed positions', async () => {
        await service.update(3, { order: 0, name: 'Sal' });

        expect(mockInitiativeRepo.update.mock.calls).toEqual([
            [3, { combatant: 'Sal', order: 0 }, tx],
            [1, { order: 1 }, tx],
            [2, { order: 2 }, tx],
        ]);
    });

    it('clamps the new position to the list bounds', async () => {
        await service.update(1, { order: 99 });

        expect(mockInitiativeRepo.update.mock.calls).toEqual([
            [2, { order: 0 }, tx],
            [3, { order: 1 }, tx],
            [1, { order: 2 }, tx],
        ]);
    });

    it('clamps a negative position to the top', async () => {
        await service.update(2, { order: -5 });

        expect(mockInitiativeRepo.update.mock.calls).toEqual([
            [2, { order: 0 }, tx],
            [1, { order: 1 }, tx],
        ]);
    });

    it('re-sorts on a new value', async () => {
        await service.update(1, { value: 10 });

        expect(mockInitiativeRepo.update.mock.calls).toEqual([
            [2, { order: 0 }, tx],
            [3, { order: 1 }, tx],
            [1, { value: 10, order: 2 }, tx],
        ]);
    });

    it('saves a new value even when the position does not change', async () => {
        await service.update(1, { value: 50, name: 'Tol' });

        expect(mockInitiativeRepo.update.mock.calls).toEqual([
            [1, { combatant: 'Tol', value: 50 }, tx],
        ]);
    });
});

describe('delete', () => {
    it('empties the order and notifies', async () => {
        await service.delete();

        expect(mockInitiativeRepo.deleteAll).toHaveBeenCalledWith();
        expect(mockEventsService.emitChange).toHaveBeenCalledOnce();
    });
});

describe('initiative events', () => {
    it('does nothing without a listener', () => {
        const events = createInitiativeEventsService();

        expect(() => events.emitChange()).not.toThrow();
    });

    it('calls the last registered listener', () => {
        const events = createInitiativeEventsService();
        const first = vi.fn();
        const second = vi.fn();
        events.onChange(first);
        events.onChange(second);

        events.emitChange();

        expect(first).not.toHaveBeenCalled();
        expect(second).toHaveBeenCalledOnce();
    });
});
