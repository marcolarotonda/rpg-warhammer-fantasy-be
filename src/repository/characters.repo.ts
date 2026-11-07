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
