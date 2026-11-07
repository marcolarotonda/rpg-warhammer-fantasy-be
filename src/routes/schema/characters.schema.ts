import { Type } from 'typebox';

import { MessageSchema } from './common.schema.js';

const Id = Type.Integer({ minimum: 1 });

const PostCharacterBodySchema = Type.Object({
    name: Type.String({ minLength: 1, maxLength: 256 }),
    raceId: Id,
    careerId: Id,
});

export const postCharacterSchema = {
    schema: {
        body: PostCharacterBodySchema,
        response: {
            201: MessageSchema,
            400: MessageSchema,
            404: MessageSchema,
            409: MessageSchema,
            500: MessageSchema,
        },
    },
};
