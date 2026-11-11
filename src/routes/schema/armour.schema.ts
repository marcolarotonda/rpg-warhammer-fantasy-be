import { Type } from 'typebox';

import {
    ArmourFieldsSchema,
    WeaponQualitySchema,
} from './characters.schema.js';
import { MessageSchema } from './common.schema.js';

const Id = Type.Integer({ minimum: 1 });

/**
 * Nullable values are written as `type: [x, null]` rather than unions (anyOf): with Fastify's
 * type coercion a union turns null into 0 or "", losing the "not set".
 */
const nullable = <T>(schema: Record<string, unknown>) =>
    Type.Unsafe<T | null>({
        ...schema,
        type: [schema['type'] as string, 'null'],
    });

const Text = (maxLength: number) =>
    Type.String({ minLength: 1, maxLength, pattern: '\\S' });

const NullablePrice = nullable<number>({ type: 'integer', minimum: 0 });

const QualityInputSchema = Type.Object(
    {
        qualityId: Id,
        grade: Type.Optional(nullable<number>({ type: 'integer', minimum: 1 })),
    },
    { additionalProperties: false },
);

/** Every editable value of a character's armour, all optional. */
const armourInputProperties = {
    name: Type.Optional(Text(256)),
    group: Type.Optional(Text(64)),
    coversHead: Type.Optional(Type.Boolean()),
    coversArms: Type.Optional(Type.Boolean()),
    coversBody: Type.Optional(Type.Boolean()),
    coversLegs: Type.Optional(Type.Boolean()),
    ap: Type.Optional(Type.Integer({ minimum: 0 })),
    penalty: Type.Optional(
        nullable<string>({ type: 'string', maxLength: 128 }),
    ),
    priceGold: Type.Optional(NullablePrice),
    priceSilver: Type.Optional(NullablePrice),
    priceCopper: Type.Optional(NullablePrice),
    notes: Type.Optional(nullable<string>({ type: 'string', maxLength: 2000 })),
    qualities: Type.Optional(Type.Array(QualityInputSchema)),
};

/** The editable values plus whether the piece is worn (not chosen when adding it). */
const armourPatchProperties = {
    ...armourInputProperties,
    worn: Type.Optional(Type.Boolean()),
};

const CatalogueArmourSchema = Type.Object({
    id: Type.Integer(),
    ...ArmourFieldsSchema,
    encumbrance: nullable<number>({ type: 'integer' }),
    availability: nullable<string>({ type: 'string' }),
    qualities: Type.Array(WeaponQualitySchema),
});

const QualityOptionSchema = Type.Object({
    id: Type.Integer(),
    name: Type.String(),
    kind: Type.Union([Type.Literal('quality'), Type.Literal('flaw')]),
    graded: Type.Boolean(),
    appliesTo: Type.Union([
        Type.Literal('weapon'),
        Type.Literal('armour'),
        Type.Literal('any'),
    ]),
    description: Type.String(),
});

const errors = {
    400: MessageSchema,
    404: MessageSchema,
    500: MessageSchema,
};

export const getArmourSchema = {
    schema: {
        response: {
            200: Type.Array(CatalogueArmourSchema),
            500: MessageSchema,
        },
    },
};

export const getArmourQualitiesSchema = {
    schema: {
        response: { 200: Type.Array(QualityOptionSchema), 500: MessageSchema },
    },
};

export const postCharacterArmourSchema = {
    schema: {
        body: Type.Object({ armourId: Id }, { additionalProperties: false }),
        response: { 201: Type.Object({ id: Type.Integer() }), ...errors },
    },
};

export const postCustomCharacterArmourSchema = {
    schema: {
        body: Type.Object(
            {
                ...armourInputProperties,
                name: Text(256),
                group: Text(64),
                ap: Type.Integer({ minimum: 0 }),
            },
            { additionalProperties: false },
        ),
        response: { 201: Type.Object({ id: Type.Integer() }), ...errors },
    },
};

export const patchCharacterArmourSchema = {
    schema: {
        params: Type.Object({ characterArmourId: Id }),
        body: Type.Object(armourPatchProperties, {
            additionalProperties: false,
            minProperties: 1,
        }),
        response: { 200: MessageSchema, ...errors },
    },
};

export const deleteCharacterArmourSchema = {
    schema: {
        params: Type.Object({ characterArmourId: Id }),
        response: { 200: MessageSchema, ...errors },
    },
};
