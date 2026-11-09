import { Type } from 'typebox';

import { MessageSchema } from './common.schema.js';

const InitiativeSchema = Type.Array(
    Type.Object({
        id: Type.Integer(),
        combatant: Type.String(),
        value: Type.Integer(),
        order: Type.Integer(),
    }),
);

export const getInitiativeSchema = {
    schema: {
        response: {
            200: InitiativeSchema,
            500: MessageSchema,
        },
    },
};

export const postInitiativeSchema = {
    schema: {
        response: {
            200: InitiativeSchema,
            404: MessageSchema,
            500: MessageSchema,
        },
    },
};

export const deleteInitiativeSchema = {
    schema: {
        response: {
            204: Type.Null(),
            500: MessageSchema,
        },
    },
};

export const patchInitiativeSchema = {
    schema: {
        params: Type.Object({ id: Type.Integer({ minimum: 1 }) }),
        body: Type.Object(
            {
                name: Type.Optional(
                    Type.String({ minLength: 1, maxLength: 64 }),
                ),
                value: Type.Optional(Type.Integer()),
                order: Type.Optional(Type.Integer({ minimum: 0 })),
            },
            { additionalProperties: false, minProperties: 1 },
        ),
        response: {
            204: Type.Null(),
            400: MessageSchema,
            500: MessageSchema,
        },
    },
};

export const postInitiativeAddSchema = {
    schema: {
        body: Type.Object({
            name: Type.String({ minLength: 1, maxLength: 60 }),
            initiative: Type.Integer({ minimum: 0 }),
            agility: Type.Integer({ minimum: 0 }),
            quantity: Type.Optional(Type.Integer({ minimum: 1, maximum: 50 })),
        }),
        response: {
            200: InitiativeSchema,
            400: MessageSchema,
            500: MessageSchema,
        },
    },
};
