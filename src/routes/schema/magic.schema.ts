import { Type } from 'typebox';

import { SpellSchema } from './characters.schema.js';
import { MessageSchema } from './common.schema.js';

const Id = Type.Integer({ minimum: 1 });

const errors = {
    400: MessageSchema,
    404: MessageSchema,
    409: MessageSchema,
    500: MessageSchema,
};

const AvailableSpellSchema = Type.Object({
    ...SpellSchema.properties,
    kind: Type.Union([
        Type.Literal('minor'),
        Type.Literal('arcane'),
        Type.Literal('lore'),
    ]),
    lore: Type.Union([Type.String(), Type.Null()]),
    cost: Type.Integer(),
});

export const getAvailableSpellsSchema = {
    schema: {
        response: { 200: Type.Array(AvailableSpellSchema), ...errors },
    },
};

export const postCharacterSpellSchema = {
    schema: {
        body: Type.Object({ spellId: Id }, { additionalProperties: false }),
        response: { 201: MessageSchema, ...errors },
    },
};

export const deleteCharacterSpellSchema = {
    schema: {
        params: Type.Object({ spellId: Id }),
        response: { 200: MessageSchema, ...errors },
    },
};
