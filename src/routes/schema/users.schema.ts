import { Type } from 'typebox';

import { MessageSchema } from './common.schema.js';

const GetUsersResponse = Type.Object({
    id: Type.Number(),
    userId: Type.String(),
    roles: Type.Array(Type.String()),
});

export const getUserSchema = {
    schema: {
        response: {
            200: GetUsersResponse,
            404: MessageSchema,
        },
    },
};

export const postUserSchema = {
    schema: {
        response: {
            201: MessageSchema,
            409: MessageSchema,
            500: MessageSchema,
        },
    },
};
