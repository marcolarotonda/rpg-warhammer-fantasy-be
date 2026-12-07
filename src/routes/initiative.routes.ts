import { AppError } from '@/errors/app.errors.js';
import type { InitiativeService } from '@/service/initiative.service.js';
import type { TypeBoxTypeProvider } from '@fastify/type-provider-typebox';
import type { FastifyInstance } from 'fastify';
import type { OutgoingHttpHeaders, ServerResponse } from 'node:http';

import {
    deleteInitiativeSchema,
    getInitiativeSchema,
    patchInitiativeSchema,
    postInitiativeAddSchema,
    postInitiativeSchema,
} from './schema/initiative.schema.js';

type InitiativeSnapshot = Awaited<ReturnType<InitiativeService['retrieve']>>;
type StreamClient = (items: InitiativeSnapshot) => void;

/** Shared by every user, as in LUT: anyone authenticated can change it. */
const initiativeRoutes = async (app: FastifyInstance) => {
    const typedApp = app.withTypeProvider<TypeBoxTypeProvider>();

    typedApp.get('/initiative', getInitiativeSchema, async (_req, res) => {
        const initiative = await typedApp.initiativeService.retrieve();
        res.status(200).send(initiative);
    });

    typedApp.post('/initiative', postInitiativeSchema, async (_req, res) => {
        const initiative = await typedApp.initiativeService.calculate();
        res.status(200).send(initiative);
    });

    typedApp.delete(
        '/initiative',
        deleteInitiativeSchema,
        async (_req, res) => {
            await typedApp.initiativeService.delete();
            res.status(204).send(null);
        },
    );

    typedApp.patch(
        '/initiative/:id',
        {
            ...patchInitiativeSchema,
            preHandler: async (req) => {
                if ('value' in req.body && 'order' in req.body) {
                    throw new AppError(
                        'Ambiguous update: specify either value or order, not both',
                        400,
                    );
                }
            },
        },
        async (req, res) => {
            await typedApp.initiativeService.update(req.params.id, req.body);
            res.status(204).send(null);
        },
    );

    typedApp.post(
        '/initiative/add',
        postInitiativeAddSchema,
        async (req, res) => {
            const initiative = await typedApp.initiativeService.add(req.body);
            res.status(200).send(initiative);
        },
    );

    const streamClients = new Set<StreamClient>();
    const openStreams = new Set<ServerResponse>();

    // close() waits for every open connection and an SSE response never ends
    // by itself: end the streams first (clients reconnect on their own)
    typedApp.addHook('preClose', async () => {
        for (const stream of openStreams) {
            stream.end();
        }
    });

    typedApp.initiativeEventsService.onChange(async () => {
        if (streamClients.size === 0) {
            return;
        }
        try {
            const items = await typedApp.initiativeService.retrieve();
            for (const send of streamClients) {
                send(items);
            }
        } catch (err) {
            app.log.error(err);
        }
    });

    typedApp.get(
        '/initiative/stream',
        { schema: { hide: true } },
        async (req, reply) => {
            // listen before reading: a change broadcast while the snapshot query
            // runs would otherwise reach neither the snapshot nor this client
            let changed: boolean;
            const markChanged: StreamClient = () => {
                changed = true;
            };
            streamClients.add(markChanged);
            let initial: InitiativeSnapshot;
            try {
                do {
                    changed = false;
                    initial = await typedApp.initiativeService.retrieve();
                } while (changed);
            } finally {
                streamClients.delete(markChanged);
            }

            // no await from here on: `send` is registered before any other change
            reply.hijack();
            const headers = {
                ...reply.getHeaders(),
                'Content-Type': 'text/event-stream',
                'Cache-Control': 'no-store',
                Connection: 'keep-alive',
                'X-Accel-Buffering': 'no',
            } as OutgoingHttpHeaders;
            reply.raw.writeHead(200, headers);

            const send: StreamClient = (items) => {
                // guards a client-disconnect race that can't be reproduced deterministically in tests
                /* v8 ignore next 3 */
                if (reply.raw.writableEnded || reply.raw.destroyed) {
                    return;
                }
                reply.raw.write(`data: ${JSON.stringify(items)}\n\n`);
            };

            send(initial);
            streamClients.add(send);
            openStreams.add(reply.raw);

            const heartbeat = setInterval(() => {
                // guards a client-disconnect race that can't be reproduced deterministically in tests
                /* v8 ignore next 3 */
                if (reply.raw.writableEnded || reply.raw.destroyed) {
                    return;
                }
                reply.raw.write(': heartbeat\n\n');
            }, 20000);

            req.raw.on('close', () => {
                clearInterval(heartbeat);
                streamClients.delete(send);
                openStreams.delete(reply.raw);
            });
        },
    );
};

export default initiativeRoutes;
