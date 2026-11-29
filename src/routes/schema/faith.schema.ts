import { Type } from 'typebox';

import { PrayerSchema } from './characters.schema.js';
import { MessageSchema } from './common.schema.js';

const Id = Type.Integer({ minimum: 1 });

const errors = {
    400: MessageSchema,
    404: MessageSchema,
    409: MessageSchema,
    500: MessageSchema,
};

const AvailableMiracleSchema = Type.Object({
    ...PrayerSchema.properties,
    cost: Type.Integer(),
});

export const getAvailableMiraclesSchema = {
    schema: {
        response: { 200: Type.Array(AvailableMiracleSchema), ...errors },
    },
};

export const postCharacterMiracleSchema = {
    schema: {
        body: Type.Object({ miracleId: Id }, { additionalProperties: false }),
        response: { 201: MessageSchema, ...errors },
    },
};

export const deleteCharacterMiracleSchema = {
    schema: {
        params: Type.Object({ miracleId: Id }),
        response: { 200: MessageSchema, ...errors },
    },
};
