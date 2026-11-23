import { WEAPON_REACHES } from '@/db/index.js';
import { Type } from 'typebox';

import {
    WeaponFieldsSchema,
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

const WeaponQualityInputSchema = Type.Object(
    {
        qualityId: Id,
        grade: Type.Optional(nullable<number>({ type: 'integer', minimum: 1 })),
    },
    { additionalProperties: false },
);

/** Every editable value of a character's weapon, all optional. */
const weaponInputProperties = {
    name: Type.Optional(Text(256)),
    group: Type.Optional(Text(64)),
    kind: Type.Optional(
        Type.Union([Type.Literal('melee'), Type.Literal('ranged')]),
    ),
    twoHanded: Type.Optional(Type.Boolean()),
    reach: Type.Optional(
        Type.Unsafe<(typeof WEAPON_REACHES)[number] | null>({
            type: ['string', 'null'],
            enum: [...WEAPON_REACHES, null],
        }),
    ),
    range: Type.Optional(nullable<string>({ type: 'string', maxLength: 32 })),
    damage: Type.Optional(nullable<number>({ type: 'integer' })),
    damageAddsSb: Type.Optional(Type.Boolean()),
    priceGold: Type.Optional(NullablePrice),
    priceSilver: Type.Optional(NullablePrice),
    priceCopper: Type.Optional(NullablePrice),
    notes: Type.Optional(nullable<string>({ type: 'string', maxLength: 2000 })),
    qualities: Type.Optional(Type.Array(WeaponQualityInputSchema)),
};

/** The editable values plus whether the weapon is wielded (not chosen when adding it). */
const weaponPatchProperties = {
    ...weaponInputProperties,
    wielded: Type.Optional(Type.Boolean()),
};

const CatalogueWeaponSchema = Type.Object({
    id: Type.Integer(),
    ...WeaponFieldsSchema,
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

export const getWeaponsSchema = {
    schema: {
        response: {
            200: Type.Array(CatalogueWeaponSchema),
            500: MessageSchema,
        },
    },
};

export const getWeaponQualitiesSchema = {
    schema: {
        response: { 200: Type.Array(QualityOptionSchema), 500: MessageSchema },
    },
};

export const postCharacterWeaponSchema = {
    schema: {
        body: Type.Object({ weaponId: Id }, { additionalProperties: false }),
        response: { 201: Type.Object({ id: Type.Integer() }), ...errors },
    },
};

export const postCustomCharacterWeaponSchema = {
    schema: {
        body: Type.Object(
            {
                ...weaponInputProperties,
                name: Text(256),
                group: Text(64),
                kind: Type.Union([
                    Type.Literal('melee'),
                    Type.Literal('ranged'),
                ]),
            },
            { additionalProperties: false },
        ),
        response: { 201: Type.Object({ id: Type.Integer() }), ...errors },
    },
};

export const patchCharacterWeaponSchema = {
    schema: {
        params: Type.Object({ characterWeaponId: Id }),
        body: Type.Object(weaponPatchProperties, {
            additionalProperties: false,
            minProperties: 1,
        }),
        response: { 200: MessageSchema, ...errors },
    },
};

export const deleteCharacterWeaponSchema = {
    schema: {
        params: Type.Object({ characterWeaponId: Id }),
        response: { 200: MessageSchema, ...errors },
    },
};
