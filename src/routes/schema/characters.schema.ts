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
    group: Type.Boolean(),
    characteristic: NamedRefSchema,
    advancement: Type.Integer(),
    value: Type.Integer(),
});

const TalentMaxSchema = Type.Object({
    type: Type.String(),
    value: Type.Union([Type.Integer(), Type.Null()]),
    characteristic: Type.Union([NamedRefSchema, Type.Null()]),
});

const CharacterCareerSchema = Type.Object({
    id: Type.Integer(),
    name: Type.String(),
    class: NamedRefSchema,
    level: Type.Integer(),
    levelName: Type.String(),
});

const CharacterTalentSchema = Type.Object({
    id: Type.Integer(),
    talentId: Type.Integer(),
    name: Type.String(),
    specialization: NullableString,
    group: Type.Boolean(),
    description: Type.String(),
    tests: NullableString,
    advancement: Type.Integer(),
    max: TalentMaxSchema,
    automatic: NullableString,
});

/**
 * A price part, null when not set. Written as `type: [integer, null]` rather than a union
 * (anyOf): with Fastify's type coercion the union turns null into 0, losing the "not set".
 */
const PricePart = Type.Unsafe<number | null>({
    type: ['integer', 'null'],
    minimum: 0,
});

const CharacterItemSchema = Type.Object({
    id: Type.Integer(),
    name: Type.String(),
    quantity: Type.Integer(),
    priceGold: PricePart,
    priceSilver: PricePart,
    priceCopper: PricePart,
});

const NullableInteger = Type.Unsafe<number | null>({
    type: ['integer', 'null'],
});

export const WeaponQualitySchema = Type.Object({
    id: Type.Integer(),
    name: Type.String(),
    kind: Type.Union([Type.Literal('quality'), Type.Literal('flaw')]),
    graded: Type.Boolean(),
    grade: NullableInteger,
    description: Type.String(),
});

/** The values shared by catalogue and character weapons. */
export const WeaponFieldsSchema = {
    name: Type.String(),
    group: Type.String(),
    kind: Type.Union([Type.Literal('melee'), Type.Literal('ranged')]),
    twoHanded: Type.Boolean(),
    reach: NullableString,
    range: NullableString,
    damage: NullableInteger,
    damageAddsSb: Type.Boolean(),
    priceGold: NullableInteger,
    priceSilver: NullableInteger,
    priceCopper: NullableInteger,
    notes: NullableString,
};

/** The values shared by catalogue and character armour. */
export const ArmourFieldsSchema = {
    name: Type.String(),
    group: Type.String(),
    coversHead: Type.Boolean(),
    coversArms: Type.Boolean(),
    coversBody: Type.Boolean(),
    coversLegs: Type.Boolean(),
    ap: Type.Integer(),
    penalty: NullableString,
    priceGold: NullableInteger,
    priceSilver: NullableInteger,
    priceCopper: NullableInteger,
    notes: NullableString,
};

/** A blessing or a miracle: range, targets and duration are text (often formulas). */
export const PrayerSchema = Type.Object({
    id: Type.Integer(),
    name: Type.String(),
    range: Type.String(),
    targets: Type.String(),
    duration: Type.String(),
    description: Type.String(),
});

/** What Benedizione and Invocazione give, each with the cult of its specialization. */
const FaithSchema = Type.Object({
    blessing: Type.Union([
        Type.Object({
            cult: NamedRefSchema,
            blessings: Type.Array(PrayerSchema),
        }),
        Type.Null(),
    ]),
    invocation: Type.Union([
        Type.Object({
            cult: NamedRefSchema,
            miracles: Type.Array(PrayerSchema),
        }),
        Type.Null(),
    ]),
});

/** A spell: the format of a prayer plus its Valore di Lancio. */
export const SpellSchema = Type.Object({
    ...PrayerSchema.properties,
    cn: Type.Integer(),
});

/** The spells memorized, grouped as Magia Minore, Arcana and del Caos give access to them. */
const MagicSchema = Type.Object({
    minor: Type.Union([Type.Array(SpellSchema), Type.Null()]),
    arcane: Type.Union([Type.Array(SpellSchema), Type.Null()]),
    lores: Type.Array(
        Type.Object({
            id: Type.Integer(),
            name: Type.String(),
            description: Type.String(),
            ingredients: NullableString,
            wind: Type.Object({
                specializationId: Type.Integer(),
                name: NullableString,
            }),
            spells: Type.Array(SpellSchema),
        }),
    ),
});

const CharacterArmourSchema = Type.Object({
    id: Type.Integer(),
    armourId: NullableInteger,
    ...ArmourFieldsSchema,
    worn: Type.Boolean(),
    qualities: Type.Array(WeaponQualitySchema),
});

const CharacterWeaponSchema = Type.Object({
    id: Type.Integer(),
    weaponId: NullableInteger,
    ...WeaponFieldsSchema,
    wielded: Type.Boolean(),
    qualities: Type.Array(WeaponQualitySchema),
});

const CharacterSheetSchema = Type.Object({
    id: Type.Integer(),
    name: Type.String(),
    race: Type.Object({
        id: Type.Integer(),
        name: Type.String(),
        woundsUseStrength: Type.Boolean(),
    }),
    career: CharacterCareerSchema,
    careerHistory: Type.Array(CharacterCareerSchema),
    tier: NamedRefSchema,
    standing: Type.Integer(),
    characteristics: Type.Array(
        Type.Object({
            id: Type.Integer(),
            name: Type.String(),
            value: Type.Integer(),
            talentBonus: Type.Integer(),
            talentBonusSource: NullableString,
            advancement: Type.Integer(),
        }),
    ),
    abilities: Type.Array(CharacterAbilitySchema),
    talents: Type.Array(CharacterTalentSchema),
    movement: Type.Integer(),
    healthCurrent: Type.Integer(),
    healthMax: Type.Integer(),
    fate: Type.Integer(),
    fortuneCurrent: Type.Integer(),
    fortuneMax: Type.Integer(),
    resilience: Type.Integer(),
    resolveCurrent: Type.Integer(),
    resolveMax: Type.Integer(),
    extraPoints: Type.Integer(),
    expActual: Type.Integer(),
    expSpent: Type.Integer(),
    moneyGold: Type.Integer(),
    moneySilver: Type.Integer(),
    moneyCopper: Type.Integer(),
    items: Type.Array(CharacterItemSchema),
    weapons: Type.Array(CharacterWeaponSchema),
    armour: Type.Array(CharacterArmourSchema),
    sin: Type.Integer(),
    faith: Type.Union([FaithSchema, Type.Null()]),
    magic: Type.Union([MagicSchema, Type.Null()]),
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

const CharacteristicField = Type.Integer({ minimum: 0 });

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

const StatField = Type.Integer({ minimum: 0 });

/**
 * Any subset of the numeric stats. The max of the pools (wounds, fortune,
 * resolve) is computed and cannot be set; their current values are capped to it.
 */
const PatchCharacterBodySchema = Type.Object(
    {
        healthCurrent: Type.Optional(StatField),
        fate: Type.Optional(StatField),
        fortuneCurrent: Type.Optional(StatField),
        resilience: Type.Optional(StatField),
        resolveCurrent: Type.Optional(StatField),
        movement: Type.Optional(Type.Integer({ minimum: 1 })),
        extraPoints: Type.Optional(StatField),
        expActual: Type.Optional(StatField),
        expSpent: Type.Optional(StatField),
        moneyGold: Type.Optional(StatField),
        moneySilver: Type.Optional(StatField),
        moneyCopper: Type.Optional(StatField),
        sin: Type.Optional(StatField),
    },
    { additionalProperties: false, minProperties: 1 },
);

/** Advancing (same career, another level) or changing career. */
export const putCharacterCareerSchema = {
    schema: {
        body: Type.Object({ careerId: Id, level: Id }),
        response: {
            200: MessageSchema,
            400: MessageSchema,
            404: MessageSchema,
            500: MessageSchema,
        },
    },
};

export const deleteCharacterCareerSchema = {
    schema: {
        params: Type.Object({ careerId: Id }),
        response: {
            200: MessageSchema,
            400: MessageSchema,
            404: MessageSchema,
            409: MessageSchema,
            500: MessageSchema,
        },
    },
};

export const patchCharacterSchema = {
    schema: {
        body: PatchCharacterBodySchema,
        response: {
            200: MessageSchema,
            400: MessageSchema,
            404: MessageSchema,
            500: MessageSchema,
        },
    },
};

export const deleteCharacterAbilitySchema = {
    schema: {
        params: Type.Object({ specializationId: Id }),
        response: {
            200: MessageSchema,
            400: MessageSchema,
            404: MessageSchema,
            500: MessageSchema,
        },
    },
};

export const patchCharacterAbilitySchema = {
    schema: {
        params: Type.Object({ specializationId: Id }),
        body: Type.Object({ advancement: Type.Integer({ minimum: 0 }) }),
        response: {
            200: MessageSchema,
            400: MessageSchema,
            404: MessageSchema,
            500: MessageSchema,
        },
    },
};

const AvailableTalentSchema = Type.Object({
    id: Type.Integer(),
    talentId: Type.Integer(),
    name: Type.String(),
    specialization: NullableString,
    group: Type.Boolean(),
    tests: NullableString,
    max: TalentMaxSchema,
    automatic: NullableString,
});

export const getAvailableTalentsSchema = {
    schema: {
        response: {
            200: Type.Array(AvailableTalentSchema),
            404: MessageSchema,
            500: MessageSchema,
        },
    },
};

export const postCharacterTalentSchema = {
    schema: {
        body: Type.Object({ specializationId: Id }),
        response: {
            201: MessageSchema,
            400: MessageSchema,
            404: MessageSchema,
            409: MessageSchema,
            500: MessageSchema,
        },
    },
};

/** At least 1: a talent taken 0 times is removed, not set to 0. */
export const patchCharacterTalentSchema = {
    schema: {
        params: Type.Object({ specializationId: Id }),
        body: Type.Object({ advancement: Type.Integer({ minimum: 1 }) }),
        response: {
            200: MessageSchema,
            400: MessageSchema,
            404: MessageSchema,
            500: MessageSchema,
        },
    },
};

export const deleteCharacterTalentSchema = {
    schema: {
        params: Type.Object({ specializationId: Id }),
        response: {
            200: MessageSchema,
            400: MessageSchema,
            404: MessageSchema,
            500: MessageSchema,
        },
    },
};

export const deleteCharacterSchema = {
    schema: {
        response: {
            200: MessageSchema,
            404: MessageSchema,
            500: MessageSchema,
        },
    },
};

/** At least one non-blank character: the name is saved trimmed. */
const ItemName = Type.String({ minLength: 1, maxLength: 256, pattern: '\\S' });

export const postCharacterItemSchema = {
    schema: {
        body: Type.Object(
            {
                name: ItemName,
                quantity: Type.Optional(Type.Integer({ minimum: 1 })),
                priceGold: Type.Optional(PricePart),
                priceSilver: Type.Optional(PricePart),
                priceCopper: Type.Optional(PricePart),
            },
            { additionalProperties: false },
        ),
        response: {
            201: Type.Object({ id: Type.Integer() }),
            400: MessageSchema,
            404: MessageSchema,
            409: MessageSchema,
            500: MessageSchema,
        },
    },
};

export const patchCharacterItemSchema = {
    schema: {
        params: Type.Object({ itemId: Id }),
        body: Type.Object(
            {
                name: Type.Optional(ItemName),
                quantity: Type.Optional(Type.Integer({ minimum: 1 })),
                priceGold: Type.Optional(PricePart),
                priceSilver: Type.Optional(PricePart),
                priceCopper: Type.Optional(PricePart),
            },
            { additionalProperties: false, minProperties: 1 },
        ),
        response: {
            200: MessageSchema,
            400: MessageSchema,
            404: MessageSchema,
            409: MessageSchema,
            500: MessageSchema,
        },
    },
};

export const deleteCharacterItemSchema = {
    schema: {
        params: Type.Object({ itemId: Id }),
        response: {
            200: MessageSchema,
            400: MessageSchema,
            404: MessageSchema,
            500: MessageSchema,
        },
    },
};
