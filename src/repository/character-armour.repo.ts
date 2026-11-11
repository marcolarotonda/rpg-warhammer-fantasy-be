import type { Db } from '@/db/db.js';
import { characterArmour, characterArmourQualities } from '@/db/index.js';
import type { QualityValue } from '@/service/item-qualities.js';
import { and, eq } from 'drizzle-orm';

/** The values of a character's armour, copied from the catalogue or typed in. */
export type CharacterArmourFields = {
    name: string;
    group: string;
    coversHead: boolean;
    coversArms: boolean;
    coversBody: boolean;
    coversLegs: boolean;
    ap: number;
    penalty: string | null;
    priceGold: number | null;
    priceSilver: number | null;
    priceCopper: number | null;
    notes: string | null;
};

export function createCharacterArmourRepo(db: Db) {
    const owned = (characterId: number, id: number) =>
        and(
            eq(characterArmour.characterId, characterId),
            eq(characterArmour.id, id),
        );

    return {
        find: async (characterId: number, id: number) => {
            return await db.query.characterArmour.findFirst({
                where: owned(characterId, id),
            });
        },
        add: async (
            characterId: number,
            armourId: number | null,
            fields: CharacterArmourFields,
            qualities: QualityValue[],
        ): Promise<number> => {
            return await db.transaction(async (tx) => {
                const [inserted] = await tx
                    .insert(characterArmour)
                    .values({ characterId, armourId, ...fields })
                    .returning({ id: characterArmour.id });
                if (!inserted) {
                    throw new Error(
                        `armour not inserted for character ${characterId}`,
                    );
                }
                if (qualities.length > 0) {
                    await tx.insert(characterArmourQualities).values(
                        qualities.map((q) => ({
                            characterArmourId: inserted.id,
                            ...q,
                        })),
                    );
                }
                return inserted.id;
            });
        },
        /** Qualities, when given, replace the current ones. */
        update: async (
            characterId: number,
            id: number,
            changes: Partial<CharacterArmourFields & { worn: boolean }>,
            qualities?: QualityValue[],
        ): Promise<void> => {
            await db.transaction(async (tx) => {
                if (Object.keys(changes).length > 0) {
                    await tx
                        .update(characterArmour)
                        .set(changes)
                        .where(owned(characterId, id));
                }
                if (qualities !== undefined) {
                    await tx
                        .delete(characterArmourQualities)
                        .where(
                            eq(characterArmourQualities.characterArmourId, id),
                        );
                    if (qualities.length > 0) {
                        await tx.insert(characterArmourQualities).values(
                            qualities.map((q) => ({
                                characterArmourId: id,
                                ...q,
                            })),
                        );
                    }
                }
            });
        },
        /** its qualities go with it (ON DELETE CASCADE) */
        remove: async (characterId: number, id: number): Promise<void> => {
            await db.delete(characterArmour).where(owned(characterId, id));
        },
    };
}

export type CharacterArmourRepo = ReturnType<typeof createCharacterArmourRepo>;
