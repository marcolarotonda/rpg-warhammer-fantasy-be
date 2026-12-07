import { InitiativeCharacteristicMissingError } from '@/errors/characters.errors.js';
import initiativeRoutes from '@/routes/initiative.routes.js';
import type { FastifyInstance } from 'fastify';
import {
    afterAll,
    beforeAll,
    beforeEach,
    describe,
    expect,
    it,
    vi,
} from 'vitest';

import { initApp } from '../utils/unit.test.utils.js';

let app: FastifyInstance;

const mockInitiativeService = {
    retrieve: vi.fn(),
    calculate: vi.fn(),
    add: vi.fn(),
    delete: vi.fn(),
    update: vi.fn(),
};

const mockInitiativeEventsService = {
    emitChange: vi.fn(),
    onChange: vi.fn(),
};

let broadcastChange: () => void | Promise<void>;

beforeAll(async () => {
    app = initApp(
        {
            initiativeService: mockInitiativeService,
            initiativeEventsService: mockInitiativeEventsService,
        },
        initiativeRoutes,
    );
    await app.ready();

    // captured before the first `beforeEach` clears the mocks: the route
    // plugin registers this listener once, at startup, not per request.
    broadcastChange = mockInitiativeEventsService.onChange.mock.calls[0]![0];
});

beforeEach(() => {
    vi.clearAllMocks();
});

describe('get /initiative', () => {
    it('200 returns the stored initiative order', async () => {
        const initiative = [
            { id: 1, combatant: 'Otto', value: 9, order: 0 },
            { id: 2, combatant: 'Franz', value: 4, order: 1 },
        ];
        mockInitiativeService.retrieve.mockResolvedValue(initiative);

        const response = await app.inject({
            method: 'GET',
            url: '/initiative',
        });

        expect(response.statusCode).toBe(200);
        expect(response.json()).toEqual(initiative);
        expect(mockInitiativeService.retrieve).toHaveBeenCalledOnce();
    });

    it('200 returns an empty array when no initiative has been stored', async () => {
        mockInitiativeService.retrieve.mockResolvedValue([]);

        const response = await app.inject({
            method: 'GET',
            url: '/initiative',
        });

        expect(response.statusCode).toBe(200);
        expect(response.json()).toEqual([]);
    });
});

describe('post /initiative', () => {
    it('200 returns the calculated initiative order', async () => {
        const initiative = [
            { id: 1, combatant: 'Otto', value: 9, order: 0 },
            { id: 2, combatant: 'Franz', value: 4, order: 1 },
        ];
        mockInitiativeService.calculate.mockResolvedValue(initiative);

        const response = await app.inject({
            method: 'POST',
            url: '/initiative',
        });

        expect(response.statusCode).toBe(200);
        expect(response.json()).toEqual(initiative);
        expect(mockInitiativeService.calculate).toHaveBeenCalledOnce();
    });

    it('404 when a character has no Initiative', async () => {
        mockInitiativeService.calculate.mockRejectedValue(
            new InitiativeCharacteristicMissingError('Otto', 'Iniziativa'),
        );

        const response = await app.inject({
            method: 'POST',
            url: '/initiative',
        });

        expect(response.statusCode).toBe(404);
        expect(response.json()).toEqual({
            message: 'character Otto has no characteristic Iniziativa',
        });
        expect(mockInitiativeService.calculate).toHaveBeenCalledOnce();
    });
});

describe('delete /initiative', () => {
    it('204 clears the stored initiative', async () => {
        mockInitiativeService.delete.mockResolvedValue(undefined);

        const response = await app.inject({
            method: 'DELETE',
            url: '/initiative',
        });

        expect(response.statusCode).toBe(204);
        expect(response.body).toBe('');
        expect(mockInitiativeService.delete).toHaveBeenCalledOnce();
    });
});

describe('patch /initiative/:id', () => {
    it('204 updates the value of an initiative item', async () => {
        const response = await app.inject({
            method: 'PATCH',
            url: '/initiative/1',
            body: { value: 8 },
        });

        expect(response.statusCode).toBe(204);
        expect(mockInitiativeService.update).toHaveBeenCalledWith(1, {
            value: 8,
        });
    });

    it('204 updates the order of an initiative item', async () => {
        const response = await app.inject({
            method: 'PATCH',
            url: '/initiative/1',
            body: { order: 2 },
        });

        expect(response.statusCode).toBe(204);
        expect(mockInitiativeService.update).toHaveBeenCalledWith(1, {
            order: 2,
        });
    });

    it('204 updates the name of an initiative item', async () => {
        const response = await app.inject({
            method: 'PATCH',
            url: '/initiative/1',
            body: { name: 'Goblin' },
        });

        expect(response.statusCode).toBe(204);
        expect(mockInitiativeService.update).toHaveBeenCalledWith(1, {
            name: 'Goblin',
        });
    });

    it('400 when both value and order are provided', async () => {
        const response = await app.inject({
            method: 'PATCH',
            url: '/initiative/1',
            body: { value: 8, order: 2 },
        });

        expect(response.statusCode).toBe(400);
        expect(response.json()).toEqual({
            message:
                'Ambiguous update: specify either value or order, not both',
        });
        expect(mockInitiativeService.update).not.toHaveBeenCalled();
    });

    it('400 with an empty body', async () => {
        const response = await app.inject({
            method: 'PATCH',
            url: '/initiative/1',
            body: {},
        });

        expect(response.statusCode).toBe(400);
        expect(mockInitiativeService.update).not.toHaveBeenCalled();
    });

    it('400 when the id param is not a number', async () => {
        const response = await app.inject({
            method: 'PATCH',
            url: '/initiative/abc',
            body: { value: 8 },
        });

        expect(response.statusCode).toBe(400);
        expect(mockInitiativeService.update).not.toHaveBeenCalled();
    });
});

describe('post /initiative/add', () => {
    it('200 returns the initiative computed from the request body', async () => {
        const body = {
            name: 'Goblin',
            initiative: 30,
            agility: 35,
            quantity: 2,
        };
        const initiative = [
            { id: 1, combatant: 'Goblin 1', value: 30, order: 0 },
            { id: 2, combatant: 'Goblin 2', value: 30, order: 1 },
        ];
        mockInitiativeService.add.mockResolvedValue(initiative);

        const response = await app.inject({
            method: 'POST',
            url: '/initiative/add',
            body,
        });

        expect(response.statusCode).toBe(200);
        expect(response.json()).toEqual(initiative);
        expect(mockInitiativeService.add).toHaveBeenCalledWith(body);
    });

    it('400 when the request body is an array', async () => {
        const response = await app.inject({
            method: 'POST',
            url: '/initiative/add',
            body: [{ name: 'Goblin', initiative: 30, agility: 35 }],
        });

        expect(response.statusCode).toBe(400);
        expect(mockInitiativeService.add).not.toHaveBeenCalled();
    });

    it.each([
        ['name', { initiative: 30, agility: 35 }],
        ['initiative', { name: 'Goblin', agility: 35 }],
        ['agility', { name: 'Goblin', initiative: 30 }],
    ])('400 when the request body is missing %s', async (_field, body) => {
        const response = await app.inject({
            method: 'POST',
            url: '/initiative/add',
            body,
        });

        expect(response.statusCode).toBe(400);
        expect(mockInitiativeService.add).not.toHaveBeenCalled();
    });

    it('400 with a quantity of 0', async () => {
        const response = await app.inject({
            method: 'POST',
            url: '/initiative/add',
            body: { name: 'Goblin', initiative: 30, agility: 35, quantity: 0 },
        });

        expect(response.statusCode).toBe(400);
        expect(mockInitiativeService.add).not.toHaveBeenCalled();
    });
});

describe('get /initiative/stream', () => {
    let baseUrl: string;

    beforeAll(async () => {
        await app.listen({ port: 0 });
        const address = app.server.address();
        const port = typeof address === 'object' && address ? address.port : 0;
        baseUrl = `http://127.0.0.1:${port}`;
    });

    afterAll(async () => {
        await app.close();
    });

    it('does not query the initiative when no client is connected', async () => {
        await broadcastChange();

        expect(mockInitiativeService.retrieve).not.toHaveBeenCalled();
    });

    it('sends the current initiative snapshot on connect', async () => {
        const initiative = [{ id: 1, combatant: 'Otto', value: 9, order: 0 }];
        mockInitiativeService.retrieve.mockResolvedValue(initiative);

        const controller = new AbortController();
        const response = await fetch(`${baseUrl}/initiative/stream`, {
            signal: controller.signal,
        });
        const reader = response.body!.getReader();
        const { value } = await reader.read();
        controller.abort();

        expect(response.headers.get('content-type')).toBe('text/event-stream');
        expect(Buffer.from(value!).toString('utf-8')).toContain(
            `data: ${JSON.stringify(initiative)}`,
        );
        expect(mockInitiativeService.retrieve).toHaveBeenCalledOnce();
    });

    it('pushes a fresh snapshot to connected clients when a change is broadcast', async () => {
        const initial = [{ id: 1, combatant: 'Otto', value: 9, order: 0 }];
        const updated = [{ id: 1, combatant: 'Otto', value: 12, order: 0 }];
        mockInitiativeService.retrieve.mockResolvedValueOnce(initial);

        const controller = new AbortController();
        const response = await fetch(`${baseUrl}/initiative/stream`, {
            signal: controller.signal,
        });
        const reader = response.body!.getReader();
        await reader.read(); // consume the initial snapshot

        mockInitiativeService.retrieve.mockResolvedValueOnce(updated);
        await broadcastChange();

        const { value } = await reader.read();
        controller.abort();

        expect(Buffer.from(value!).toString('utf-8')).toContain(
            `data: ${JSON.stringify(updated)}`,
        );
    });

    it('re-reads the snapshot when a change is broadcast while it is being queried', async () => {
        const stale = [{ id: 1, combatant: 'Otto', value: 9, order: 0 }];
        const updated = [{ id: 1, combatant: 'Otto', value: 12, order: 0 }];
        let resolveStale!: (items: typeof stale) => void;
        mockInitiativeService.retrieve
            .mockReturnValueOnce(
                new Promise((resolve) => {
                    resolveStale = resolve;
                }),
            )
            .mockResolvedValueOnce(updated) // the broadcast query
            .mockResolvedValueOnce(updated); // the snapshot, read again

        const controller = new AbortController();
        const pending = fetch(`${baseUrl}/initiative/stream`, {
            signal: controller.signal,
        });
        await vi.waitFor(() =>
            expect(mockInitiativeService.retrieve).toHaveBeenCalledOnce(),
        );

        await broadcastChange();
        resolveStale(stale);

        const response = await pending;
        const reader = response.body!.getReader();
        const { value } = await reader.read();
        controller.abort();

        const body = Buffer.from(value!).toString('utf-8');
        expect(body).toContain(`data: ${JSON.stringify(updated)}`);
        expect(body).not.toContain(JSON.stringify(stale));
        expect(mockInitiativeService.retrieve).toHaveBeenCalledTimes(3);
    });

    it('stops listening for changes when the snapshot query fails', async () => {
        mockInitiativeService.retrieve.mockRejectedValueOnce(
            new Error('db unavailable'),
        );

        const response = await fetch(`${baseUrl}/initiative/stream`);
        expect(response.status).toBe(500);

        mockInitiativeService.retrieve.mockClear();
        await broadcastChange();
        expect(mockInitiativeService.retrieve).not.toHaveBeenCalled();
    });

    it('logs the error instead of crashing when the broadcast query fails', async () => {
        const errorSpy = vi.spyOn(app.log, 'error').mockImplementation(() => {
            return app.log;
        });
        mockInitiativeService.retrieve.mockResolvedValueOnce([]);

        const controller = new AbortController();
        const response = await fetch(`${baseUrl}/initiative/stream`, {
            signal: controller.signal,
        });
        const reader = response.body!.getReader();
        await reader.read(); // consume the initial snapshot

        const broadcastError = new Error('db unavailable');
        mockInitiativeService.retrieve.mockRejectedValueOnce(broadcastError);
        await broadcastChange();
        controller.abort();

        expect(errorSpy).toHaveBeenCalledWith(broadcastError);
    });

    it('sends a heartbeat comment to keep the connection alive', async () => {
        mockInitiativeService.retrieve.mockResolvedValueOnce([]);
        vi.useFakeTimers({ shouldAdvanceTime: true });

        try {
            const controller = new AbortController();
            const response = await fetch(`${baseUrl}/initiative/stream`, {
                signal: controller.signal,
            });
            const reader = response.body!.getReader();
            await reader.read(); // consume the initial snapshot

            const heartbeat = reader.read();
            await vi.advanceTimersByTimeAsync(20000);
            const { value } = await heartbeat;
            controller.abort();

            expect(Buffer.from(value!).toString('utf-8')).toContain(
                ': heartbeat',
            );
        } finally {
            vi.useRealTimers();
        }
    });
});

describe('closing the app with an open /initiative/stream', () => {
    it('ends the stream so close() does not wait for the client', async () => {
        const closingApp = initApp(
            {
                initiativeService: mockInitiativeService,
                initiativeEventsService: mockInitiativeEventsService,
            },
            initiativeRoutes,
        );
        await closingApp.listen({ port: 0 });
        const address = closingApp.server.address();
        const port = typeof address === 'object' && address ? address.port : 0;
        mockInitiativeService.retrieve.mockResolvedValueOnce([]);

        const response = await fetch(
            `http://127.0.0.1:${port}/initiative/stream`,
        );
        const reader = response.body!.getReader();
        await reader.read(); // consume the initial snapshot

        const closed = closingApp.close().then(() => 'closed');
        const timeout = new Promise((resolve) =>
            setTimeout(() => resolve('timeout'), 2000),
        );

        expect(await Promise.race([closed, timeout])).toBe('closed');
        expect((await reader.read()).done).toBe(true);
    });
});
