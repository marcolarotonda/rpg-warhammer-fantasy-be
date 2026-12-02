import {
    type CharacterInsert,
    characterAbilities,
    characterCareers,
    characterCharacteristics,
    characterItems,
    characterTalents,
    characters,
} from '@/db/index.js';
import type { schema } from '@/db/schema.js';
import { and, asc, eq } from 'drizzle-orm';
import type { NodePgQueryResultHKT } from 'drizzle-orm/node-postgres';
import type { PgDatabase } from 'drizzle-orm/pg-core';

/** The database or a transaction on it. */
type Executor = PgDatabase<NodePgQueryResultHKT, typeof schema>;

export type NewCharacter = {
    character: Omit<CharacterInsert, 'id'>;
    characteristics: {
        characteristicId: number;
        value: number;
        advancement: number;
    }[];
    career: { careerId: number; level: number };
};

export type CharacteristicChanges = {
    value?: number;
    advancement?: number;
};

/** The numeric stats of the character a user can set freely. */
export const CHARACTER_STAT_FIELDS = [
    'healthCurrent',
    'fate',
    'fortuneCurrent',
    'resilience',
    'resolveCurrent',
    'movement',
    'extraPoints',
    'expActual',
    'expSpent',
    'moneyGold',
    'moneySilver',
    'moneyCopper',
    'sin',
] as const;

export type CharacterStatField = (typeof CHARACTER_STAT_FIELDS)[number];

export type ItemPrice = {
    priceGold: number | null;
    priceSilver: number | null;
    priceCopper: number | null;
};
export type NewItem = { name: string; quantity: number } & ItemPrice;
export type ItemChanges = Partial<NewItem>;
export type CharacterStatsChanges = Partial<Record<CharacterStatField, number>>;

export function createCharactersRepo(db: Executor) {
    return {
        ...createCharactersQueries(db),
        /** Runs fn with queries that all share one transaction. */
        transaction: async <T>(
            fn: (queries: CharactersQueries) => Promise<T>,
        ): Promise<T> => {
            return await db.transaction(
                async (tx) => await fn(createCharactersQueries(tx)),
            );
        },
    };
}

function createCharactersQueries(db: Executor) {
    return {
        findActiveWithSheet: async (userId: number) => {
            return await db.query.characters.findFirst({
                where: and(
                    eq(characters.userId, userId),
                    eq(characters.active, true),
                ),
                with: {
                    race: {
                        columns: {
                            id: true,
                            name: true,
                            woundsUseStrength: true,
                        },
                    },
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
                    items: { orderBy: (item) => asc(item.id) },
                    armour: {
                        orderBy: (piece) => asc(piece.id),
                        with: {
                            qualities: {
                                with: { quality: true },
                                orderBy: (q) => asc(q.id),
                            },
                        },
                    },
                    weapons: {
                        orderBy: (weapon) => asc(weapon.id),
                        with: {
                            qualities: {
                                with: { quality: true },
                                orderBy: (q) => asc(q.id),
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
        /**
         * The active character of every user, with its characteristics and talents: for the
         * initiative (Riflessi da Combattimento adds to it).
         */
        findAllActiveWithCharacteristics: async () => {
            return await db.query.characters.findMany({
                columns: { id: true, name: true },
                where: eq(characters.active, true),
                with: {
                    characteristics: {
                        columns: { value: true, advancement: true },
                        with: { characteristic: { columns: { name: true } } },
                    },
                    talents: {
                        columns: { advancement: true },
                        with: {
                            specialization: {
                                columns: {},
                                with: {
                                    talent: { columns: { name: true } },
                                },
                            },
                        },
                    },
                },
            });
        },
        /** What the max of the pools depend on, with their current values. */
        findPools: async (characterId: number) => {
            const found = await db.query.characters.findFirst({
                columns: {
                    healthCurrent: true,
                    fortuneCurrent: true,
                    resolveCurrent: true,
                    fate: true,
                    resilience: true,
                },
                where: eq(characters.id, characterId),
                with: {
                    race: { columns: { woundsUseStrength: true } },
                    characteristics: {
                        columns: { value: true, advancement: true },
                        with: { characteristic: { columns: { name: true } } },
                    },
                    talents: {
                        columns: { advancement: true },
                        with: {
                            specialization: {
                                columns: {},
                                with: {
                                    talent: { columns: { name: true } },
                                },
                            },
                        },
                    },
                },
            });
            if (!found) {
                throw new Error(`character ${characterId} not found`);
            }
            return found;
        },
        findActiveId: async (userId: number): Promise<number | undefined> => {
            const found = await db.query.characters.findFirst({
                columns: { id: true },
                where: and(
                    eq(characters.userId, userId),
                    eq(characters.active, true),
                ),
            });
            return found?.id;
        },
        /** ids of the ability specializations the character owns */
        findAbilitySpecializationIds: async (
            characterId: number,
        ): Promise<number[]> => {
            const rows = await db.query.characterAbilities.findMany({
                columns: { specializationId: true },
                where: eq(characterAbilities.characterId, characterId),
            });
            return rows.map((r) => r.specializationId);
        },
        addAbility: async (
            characterId: number,
            specializationId: number,
        ): Promise<void> => {
            await db
                .insert(characterAbilities)
                .values({ characterId, specializationId, advancement: 0 });
        },
        findCharacteristic: async (
            characterId: number,
            characteristicId: number,
        ) => {
            return await db.query.characterCharacteristics.findFirst({
                columns: { value: true, advancement: true },
                where: and(
                    eq(characterCharacteristics.characterId, characterId),
                    eq(
                        characterCharacteristics.characteristicId,
                        characteristicId,
                    ),
                ),
            });
        },
        updateCharacteristic: async (
            characterId: number,
            characteristicId: number,
            changes: CharacteristicChanges,
        ): Promise<void> => {
            await db
                .update(characterCharacteristics)
                .set(changes)
                .where(
                    and(
                        eq(characterCharacteristics.characterId, characterId),
                        eq(
                            characterCharacteristics.characteristicId,
                            characteristicId,
                        ),
                    ),
                );
        },
        /** Creates the row when missing (a basic ability shown in its generic form). */
        setAbilityAdvancement: async (
            characterId: number,
            specializationId: number,
            advancement: number,
        ): Promise<void> => {
            await db
                .insert(characterAbilities)
                .values({ characterId, specializationId, advancement })
                .onConflictDoUpdate({
                    target: [
                        characterAbilities.characterId,
                        characterAbilities.specializationId,
                    ],
                    set: { advancement },
                });
        },
        removeAbility: async (
            characterId: number,
            specializationId: number,
        ): Promise<void> => {
            await db
                .delete(characterAbilities)
                .where(
                    and(
                        eq(characterAbilities.characterId, characterId),
                        eq(
                            characterAbilities.specializationId,
                            specializationId,
                        ),
                    ),
                );
        },
        /** ids of the talent specializations the character owns */
        findTalentSpecializationIds: async (
            characterId: number,
        ): Promise<number[]> => {
            const rows = await db.query.characterTalents.findMany({
                columns: { specializationId: true },
                where: eq(characterTalents.characterId, characterId),
            });
            return rows.map((r) => r.specializationId);
        },
        /** A talent is taken once when added. */
        addTalent: async (
            characterId: number,
            specializationId: number,
        ): Promise<void> => {
            await db
                .insert(characterTalents)
                .values({ characterId, specializationId, advancement: 1 });
        },
        setTalentAdvancement: async (
            characterId: number,
            specializationId: number,
            advancement: number,
        ): Promise<void> => {
            await db
                .update(characterTalents)
                .set({ advancement })
                .where(
                    and(
                        eq(characterTalents.characterId, characterId),
                        eq(characterTalents.specializationId, specializationId),
                    ),
                );
        },
        removeTalent: async (
            characterId: number,
            specializationId: number,
        ): Promise<void> => {
            await db
                .delete(characterTalents)
                .where(
                    and(
                        eq(characterTalents.characterId, characterId),
                        eq(characterTalents.specializationId, specializationId),
                    ),
                );
        },
        findCareers: async (characterId: number) => {
            return await db.query.characterCareers.findMany({
                columns: { id: true, careerId: true, level: true, order: true },
                where: eq(characterCareers.characterId, characterId),
            });
        },
        addCareer: async (career: {
            characterId: number;
            careerId: number;
            level: number;
            order: number;
        }): Promise<void> => {
            await db.insert(characterCareers).values(career);
        },
        updateCareer: async (
            id: number,
            changes: { level: number; order: number },
        ): Promise<void> => {
            await db
                .update(characterCareers)
                .set(changes)
                .where(eq(characterCareers.id, id));
        },
        removeCareer: async (id: number): Promise<void> => {
            await db
                .delete(characterCareers)
                .where(eq(characterCareers.id, id));
        },
        /** Tier and standing follow the level of the current career. */
        updateStatus: async (
            characterId: number,
            status: { tierId: number; standing: number },
        ): Promise<void> => {
            await db
                .update(characters)
                .set(status)
                .where(eq(characters.id, characterId));
        },
        updateStats: async (
            characterId: number,
            changes: CharacterStatsChanges,
        ): Promise<void> => {
            await db
                .update(characters)
                .set(changes)
                .where(eq(characters.id, characterId));
        },
        findItems: async (characterId: number) => {
            return await db.query.characterItems.findMany({
                columns: { id: true, name: true },
                where: eq(characterItems.characterId, characterId),
            });
        },
        addItem: async (
            characterId: number,
            item: NewItem,
        ): Promise<number> => {
            const [inserted] = await db
                .insert(characterItems)
                .values({ characterId, ...item })
                .returning({ id: characterItems.id });
            if (!inserted) {
                throw new Error(
                    `item not inserted for character ${characterId}`,
                );
            }
            return inserted.id;
        },
        updateItem: async (
            characterId: number,
            itemId: number,
            changes: ItemChanges,
        ): Promise<void> => {
            await db
                .update(characterItems)
                .set(changes)
                .where(
                    and(
                        eq(characterItems.characterId, characterId),
                        eq(characterItems.id, itemId),
                    ),
                );
        },
        removeItem: async (
            characterId: number,
            itemId: number,
        ): Promise<void> => {
            await db
                .delete(characterItems)
                .where(
                    and(
                        eq(characterItems.characterId, characterId),
                        eq(characterItems.id, itemId),
                    ),
                );
        },
        /** Soft delete: the character stays in the DB, no longer active. */
        deactivate: async (characterId: number): Promise<void> => {
            await db
                .update(characters)
                .set({ active: false })
                .where(eq(characters.id, characterId));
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

export type CharactersQueries = ReturnType<typeof createCharactersQueries>;
export type CharactersRepo = ReturnType<typeof createCharactersRepo>;
export type CharacterWithSheet = NonNullable<
    Awaited<ReturnType<CharactersRepo['findActiveWithSheet']>>
>;
