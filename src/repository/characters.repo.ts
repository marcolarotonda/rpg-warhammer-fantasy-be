import type { Db } from '@/db/db.js';
import {
    type CharacterInsert,
    characterCareers,
    characterCharacteristics,
    characters,
} from '@/db/index.js';
import { and, eq } from 'drizzle-orm';

export type NewCharacter = {
    character: Omit<CharacterInsert, 'id'>;
    characteristics: {
        characteristicId: number;
        value: number;
        advancement: number;
    }[];
    career: { careerId: number; level: number };
};

export function createCharactersRepo(db: Db) {
    return {
        findActiveWithSheet: async (userId: number) => {
            return await db.query.characters.findFirst({
                where: and(
                    eq(characters.userId, userId),
                    eq(characters.active, true),
                ),
                with: {
                    race: { columns: { id: true, name: true } },
                    tier: { columns: { id: true, name: true } },
                    characteristics: { with: { characteristic: true } },
                    abilities: {
                        with: {
                            specialization: {
                                with: {
                                    ability: {
                                        with: {
                                            characteristic: {
                                                columns: {
                                                    id: true,
                                                    name: true,
                                                },
                                            },
                                        },
                                    },
                                },
                            },
                        },
                    },
                    talents: {
                        with: {
                            specialization: {
                                with: {
                                    talent: {
                                        with: {
                                            maxCharacteristic: {
                                                columns: {
                                                    id: true,
                                                    name: true,
                                                },
                                            },
                                        },
                                    },
                                },
                            },
                        },
                    },
                    careers: {
                        with: {
                            career: {
                                columns: { id: true, name: true },
                                with: {
                                    class: {
                                        columns: { id: true, name: true },
                                    },
                                    status: {
                                        columns: { level: true, name: true },
                                    },
                                },
                            },
                        },
                    },
                },
            });
        },
        hasActiveCharacter: async (userId: number): Promise<boolean> => {
            const found = await db.query.characters.findFirst({
                columns: { id: true },
                where: and(
                    eq(characters.userId, userId),
                    eq(characters.active, true),
                ),
            });
            return found !== undefined;
        },
        nameExists: async (userId: number, name: string): Promise<boolean> => {
            const found = await db.query.characters.findFirst({
                columns: { id: true },
                where: and(
                    eq(characters.userId, userId),
                    eq(characters.name, name),
                ),
            });
            return found !== undefined;
        },
        create: async (input: NewCharacter): Promise<void> => {
            await db.transaction(async (tx) => {
                const [inserted] = await tx
                    .insert(characters)
                    .values(input.character)
                    .returning({ id: characters.id });
                const characterId = inserted!.id;

                await tx.insert(characterCharacteristics).values(
                    input.characteristics.map((c) => ({
                        ...c,
                        characterId,
                    })),
                );
                await tx
                    .insert(characterCareers)
                    .values({ ...input.career, characterId, order: 1 });
            });
        },
    };
}

export type CharactersRepo = ReturnType<typeof createCharactersRepo>;
export type CharacterWithSheet = NonNullable<
    Awaited<ReturnType<CharactersRepo['findActiveWithSheet']>>
>;
