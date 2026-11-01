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

const RaceAbilitySchema = Type.Object({
    id: Type.Integer(),
    abilityId: Type.Integer(),
    name: Type.String(),
    specialization: NullableString,
    anySpecialization: Type.Boolean(),
    basic: Type.Boolean(),
    characteristic: NamedRefSchema,
});

const RaceTalentSchema = Type.Object({
    id: Type.Integer(),
    talentId: Type.Integer(),
    name: Type.String(),
    specialization: NullableString,
    anySpecialization: Type.Boolean(),
    description: Type.String(),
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
    abilities: Type.Array(RaceAbilitySchema),
    talents: Type.Array(RaceTalentSchema),
    talentChoices: Type.Array(
        Type.Object({
            id: Type.Integer(),
            options: Type.Array(RaceTalentSchema),
        }),
    ),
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
