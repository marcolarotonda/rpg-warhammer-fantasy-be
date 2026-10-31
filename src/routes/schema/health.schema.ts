import { Type } from 'typebox';

import { MessageSchema } from './common.schema.js';

const HealthSchema = Type.Object({
    status: Type.Literal('ok'),
});

export const getLiveSchema = {
    config: {
        public: true,
    },
    schema: {
        response: {
            200: HealthSchema,
        },
    },
};

export const getReadySchema = {
    config: {
        public: true,
    },
    schema: {
        response: {
            200: HealthSchema,
            503: MessageSchema,
        },
    },
};
