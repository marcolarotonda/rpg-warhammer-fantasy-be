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

const NamedRefSchema = Type.Object({
    id: Type.Integer(),
    name: Type.String(),
});

const NullableString = Type.Union([Type.String(), Type.Null()]);

const CharacterAbilitySchema = Type.Object({
    id: Type.Integer(),
    abilityId: Type.Integer(),
    name: Type.String(),
    specialization: NullableString,
    basic: Type.Boolean(),
    characteristic: NamedRefSchema,
    advancement: Type.Integer(),
    value: Type.Integer(),
});

const CharacterTalentSchema = Type.Object({
    id: Type.Integer(),
    talentId: Type.Integer(),
    name: Type.String(),
    specialization: NullableString,
    description: Type.String(),
    tests: NullableString,
    advancement: Type.Integer(),
    max: Type.Object({
        type: Type.String(),
        value: Type.Union([Type.Integer(), Type.Null()]),
        characteristic: Type.Union([NamedRefSchema, Type.Null()]),
    }),
});

const CharacterSheetSchema = Type.Object({
    id: Type.Integer(),
    name: Type.String(),
    race: NamedRefSchema,
    career: Type.Object({
        id: Type.Integer(),
        name: Type.String(),
        class: NamedRefSchema,
        level: Type.Integer(),
        levelName: Type.String(),
    }),
    tier: NamedRefSchema,
    standing: Type.Integer(),
    characteristics: Type.Array(
        Type.Object({
            id: Type.Integer(),
            name: Type.String(),
            value: Type.Integer(),
            advancement: Type.Integer(),
        }),
    ),
    abilities: Type.Array(CharacterAbilitySchema),
    talents: Type.Array(CharacterTalentSchema),
    movement: Type.Integer(),
    healthCurrent: Type.Integer(),
    healthMax: Type.Integer(),
    fateCurrent: Type.Integer(),
    fateMax: Type.Integer(),
    fortuneCurrent: Type.Integer(),
    fortuneMax: Type.Integer(),
    resilienceCurrent: Type.Integer(),
    resilienceMax: Type.Integer(),
    resolveCurrent: Type.Integer(),
    resolveMax: Type.Integer(),
    extraPoints: Type.Integer(),
    expActual: Type.Integer(),
    expSpent: Type.Integer(),
    expTotal: Type.Integer(),
    moneyGold: Type.Integer(),
    moneySilver: Type.Integer(),
    moneyCopper: Type.Integer(),
});

export const getCharacterSchema = {
    schema: {
        response: {
            200: CharacterSheetSchema,
            404: MessageSchema,
            500: MessageSchema,
        },
    },
};

const AvailableAbilitySchema = Type.Object({
    id: Type.Integer(),
    abilityId: Type.Integer(),
    name: Type.String(),
    specialization: NullableString,
    basic: Type.Boolean(),
    group: Type.Boolean(),
    characteristic: NamedRefSchema,
});

export const getAvailableAbilitiesSchema = {
    schema: {
        response: {
            200: Type.Array(AvailableAbilitySchema),
            404: MessageSchema,
            500: MessageSchema,
        },
    },
};

const PostCharacterAbilityBodySchema = Type.Object({
    specializationId: Id,
});

export const postCharacterAbilitySchema = {
    schema: {
        body: PostCharacterAbilityBodySchema,
        response: {
            201: MessageSchema,
            400: MessageSchema,
            404: MessageSchema,
            409: MessageSchema,
            500: MessageSchema,
        },
    },
};

/** Each field alone is bounded; their sum is checked by the service. */
const CharacteristicField = Type.Integer({ minimum: 0, maximum: 99 });

const PatchCharacteristicBodySchema = Type.Object(
    {
        value: Type.Optional(CharacteristicField),
        advancement: Type.Optional(CharacteristicField),
    },
    { additionalProperties: false, minProperties: 1 },
);

export const patchCharacteristicSchema = {
    schema: {
        params: Type.Object({ characteristicId: Id }),
        body: PatchCharacteristicBodySchema,
        response: {
            200: MessageSchema,
            400: MessageSchema,
            404: MessageSchema,
            500: MessageSchema,
        },
    },
};
