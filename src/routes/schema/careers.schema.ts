import { Type } from 'typebox';

import { MessageSchema } from './common.schema.js';

const IdName = Type.Object({
    id: Type.Integer(),
    name: Type.String(),
});

const GetClassesResponse = Type.Array(
    Type.Object({
        id: Type.Integer(),
        name: Type.String(),
        careers: Type.Array(IdName),
    }),
);

const CareerItem = Type.Object({
    id: Type.Integer(),
    name: Type.String(),
    specialization: Type.Union([Type.String(), Type.Null()]),
    anySpecialization: Type.Boolean(),
    choiceGroup: Type.Union([Type.Integer(), Type.Null()]),
});

const GetCareerResponse = Type.Object({
    id: Type.Integer(),
    name: Type.String(),
    class: IdName,
    levels: Type.Array(
        Type.Object({
            level: Type.Integer(),
            name: Type.String(),
            status: Type.Object({
                tier: Type.String(),
                standing: Type.Integer(),
            }),
            characteristics: Type.Array(IdName),
            abilities: Type.Array(CareerItem),
            talents: Type.Array(CareerItem),
        }),
    ),
});

export const getClassesSchema = {
    schema: {
        response: {
            200: GetClassesResponse,
        },
    },
};

export const getCareerSchema = {
    schema: {
        params: Type.Object({
            id: Type.Integer({ minimum: 1 }),
        }),
        response: {
            200: GetCareerResponse,
            404: MessageSchema,
        },
    },
};
