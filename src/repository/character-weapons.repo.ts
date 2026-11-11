import type { Db } from '@/db/db.js';
import {
    type WeaponKind,
    type WeaponReach,
    characterWeaponQualities,
    characterWeapons,
} from '@/db/index.js';
import { and, eq } from 'drizzle-orm';

/** The values of a character's weapon, copied from the catalogue or typed in. */
export type CharacterWeaponFields = {
    name: string;
    group: string;
    kind: WeaponKind;
    twoHanded: boolean;
    reach: WeaponReach | null;
    range: string | null;
    damage: number | null;
    damageAddsSb: boolean;
    priceGold: number | null;
    priceSilver: number | null;
    priceCopper: number | null;
    notes: string | null;
};

export type WeaponQualityValue = { qualityId: number; grade: number | null };

export function createCharacterWeaponsRepo(db: Db) {
    return {
        find: async (characterId: number, id: number) => {
            return await db.query.characterWeapons.findFirst({
                where: and(
                    eq(characterWeapons.characterId, characterId),
                    eq(characterWeapons.id, id),
                ),
            });
        },
        add: async (
            characterId: number,
            weaponId: number | null,
            fields: CharacterWeaponFields,
            qualities: WeaponQualityValue[],
        ): Promise<number> => {
            return await db.transaction(async (tx) => {
                const [inserted] = await tx
                    .insert(characterWeapons)
                    .values({ characterId, weaponId, ...fields })
                    .returning({ id: characterWeapons.id });
                if (!inserted) {
                    throw new Error(
                        `weapon not inserted for character ${characterId}`,
                    );
                }
                if (qualities.length > 0) {
                    await tx.insert(characterWeaponQualities).values(
                        qualities.map((q) => ({
                            characterWeaponId: inserted.id,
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
            changes: Partial<CharacterWeaponFields>,
            qualities?: WeaponQualityValue[],
        ): Promise<void> => {
            await db.transaction(async (tx) => {
                if (Object.keys(changes).length > 0) {
                    await tx
                        .update(characterWeapons)
                        .set(changes)
                        .where(
                            and(
                                eq(characterWeapons.characterId, characterId),
                                eq(characterWeapons.id, id),
                            ),
                        );
                }
                if (qualities !== undefined) {
                    await tx
                        .delete(characterWeaponQualities)
                        .where(
                            eq(characterWeaponQualities.characterWeaponId, id),
                        );
                    if (qualities.length > 0) {
                        await tx.insert(characterWeaponQualities).values(
                            qualities.map((q) => ({
                                characterWeaponId: id,
                                ...q,
                            })),
                        );
                    }
                }
            });
        },
        /** its qualities go with it (ON DELETE CASCADE) */
        remove: async (characterId: number, id: number): Promise<void> => {
            await db
                .delete(characterWeapons)
                .where(
                    and(
                        eq(characterWeapons.characterId, characterId),
                        eq(characterWeapons.id, id),
                    ),
                );
        },
    };
}

export type CharacterWeaponsRepo = ReturnType<
    typeof createCharacterWeaponsRepo
>;
