import { Type } from 'typebox';

import { MessageSchema } from './common.schema.js';

const NamedRefSchema = Type.Object({
    id: Type.Integer(),
    name: Type.String(),
});

const NullableString = Type.Union([Type.String(), Type.Null()]);

const RaceCharacteristicSchema = Type.Object({
    id: Type.Integer(),
    name: Type.String(),
    modifier: Type.Integer(),
});

const CreationAbilitySchema = Type.Object({
    id: Type.Integer(),
    abilityId: Type.Integer(),
    name: Type.String(),
    specialization: NullableString,
    anySpecialization: Type.Boolean(),
    basic: Type.Boolean(),
    characteristic: NamedRefSchema,
});

const CreationTalentSchema = Type.Object({
    id: Type.Integer(),
    talentId: Type.Integer(),
    name: Type.String(),
    specialization: NullableString,
    anySpecialization: Type.Boolean(),
    description: Type.String(),
});

const AbilityChoiceSchema = Type.Object({
    id: Type.Integer(),
    options: Type.Array(CreationAbilitySchema),
});

const TalentChoiceSchema = Type.Object({
    id: Type.Integer(),
    options: Type.Array(CreationTalentSchema),
});

const RaceCreationOptionSchema = Type.Object({
    id: Type.Integer(),
    name: Type.String(),
    characteristics: Type.Array(RaceCharacteristicSchema),
    woundsUseStrength: Type.Boolean(),
    fate: Type.Integer(),
    resilience: Type.Integer(),
    extraPoints: Type.Integer(),
    movement: Type.Integer(),
    abilities: Type.Array(CreationAbilitySchema),
    talents: Type.Array(CreationTalentSchema),
    talentChoices: Type.Array(TalentChoiceSchema),
    randomTalents: Type.Integer(),
});

export const getCreationRacesSchema = {
    schema: {
        response: {
            200: Type.Array(RaceCreationOptionSchema),
            500: MessageSchema,
        },
    },
};

const ClassWithCareersSchema = Type.Object({
    id: Type.Integer(),
    name: Type.String(),
    careers: Type.Array(NamedRefSchema),
});

const CareerLevelSchema = Type.Object({
    level: Type.Integer(),
    name: Type.String(),
    status: Type.Object({
        tier: Type.String(),
        standing: Type.Integer(),
    }),
    characteristics: Type.Array(NamedRefSchema),
    abilities: Type.Array(CreationAbilitySchema),
    abilityChoices: Type.Array(AbilityChoiceSchema),
    talents: Type.Array(CreationTalentSchema),
    talentChoices: Type.Array(TalentChoiceSchema),
});

const CareerCreationOptionSchema = Type.Object({
    id: Type.Integer(),
    name: Type.String(),
    class: NamedRefSchema,
    levels: Type.Array(CareerLevelSchema),
});

export const getCreationClassesSchema = {
    schema: {
        response: {
            200: Type.Array(ClassWithCareersSchema),
            500: MessageSchema,
        },
    },
};

export const getCreationCareerSchema = {
    schema: {
        params: Type.Object({
            id: Type.Integer({ minimum: 1 }),
        }),
        response: {
            200: CareerCreationOptionSchema,
            404: MessageSchema,
            500: MessageSchema,
        },
    },
};
