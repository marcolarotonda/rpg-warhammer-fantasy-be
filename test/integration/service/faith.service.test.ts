import type { Db } from '@/db/db.js';
import {
    blessings,
    characterMiracles,
    characterTalents,
    characters,
    cultBlessings,
    cults,
    miracles,
    races,
    talentSpecializations,
    talents,
    tiers,
    users,
} from '@/db/index.js';
import {
    InvocationMissingError,
    MiracleAlreadyOwnedError,
    MiracleOfAnotherCultError,
} from '@/errors/faith.errors.js';
import { createCharacterMiraclesRepo } from '@/repository/character-miracles.repo.js';
import { createCharactersRepo } from '@/repository/characters.repo.js';
import { createFaithRepo } from '@/repository/faith.repo.js';
import { createUsersRepo } from '@/repository/users.repo.js';
import {
    type FaithService,
    createFaithService,
} from '@/service/faith.service.js';
import type { StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import { and, eq, sql } from 'drizzle-orm';
import { randomUUID } from 'node:crypto';
import type { Pool } from 'pg';
import {
    afterAll,
    afterEach,
    beforeAll,
    beforeEach,
    describe,
    expect,
    it,
} from 'vitest';

import {
    closePool,
    createPgContainer,
    migrateTestSchema,
    stopContainer,
} from '../utils/container.db.js';

let container: StartedPostgreSqlContainer;
let db: Db;
let pool: Pool;
let service: FaithService;

beforeAll(async () => {
    const pg = await createPgContainer();
    container = pg.container;
    db = pg.db;
    pool = pg.pool;
    await migrateTestSchema(db);

    service = createFaithService(
        createUsersRepo(db),
        createCharactersRepo(db),
        createFaithRepo(db),
        createCharacterMiraclesRepo(db),
    );
}, 60_000);

afterAll(async () => {
    await closePool(pool);
    await stopContainer(container);
});

afterEach(async () => {
    await db.execute(sql`
        TRUNCATE TABLE
            character_miracles, miracles, cult_blessings, blessings, cults,
            character_talent, talent_specializations, talents,
            characters, races, tiers, users
        RESTART IDENTITY CASCADE
    `);
});

type Seed = Awaited<ReturnType<typeof seed>>;

/**
 * Sigmar and Ulric, each with the specializations of Benedizione and
 * Invocazione; two blessings (one shared) and three miracles. A user with an
 * active character that has no talent yet.
 */
async function seed() {
    const [blessingTalent, invocationTalent] = await db
        .insert(talents)
        .values(
            ['Benedizione (Sapere Divino)', 'Invocazione (Sapere Divino)'].map(
                (name) => ({
                    name,
                    description: `${name} description`,
                    group: true,
                    maxType: 'fixed',
                    maxValue: 1,
                }),
            ),
        )
        .returning();
    const [blessSigmar, blessUlric, invokeSigmar, invokeUlric] = await db
        .insert(talentSpecializations)
        .values([
            { talentId: blessingTalent!.id, name: 'Sigmar' },
            { talentId: blessingTalent!.id, name: 'Ulric' },
            { talentId: invocationTalent!.id, name: 'Sigmar' },
            { talentId: invocationTalent!.id, name: 'Ulric' },
        ])
        .returning();
    const [sigmar, ulric] = await db
        .insert(cults)
        .values([
            {
                name: 'Sigmar',
                blessingSpecializationId: blessSigmar!.id,
                invocationSpecializationId: invokeSigmar!.id,
            },
            {
                name: 'Ulric',
                blessingSpecializationId: blessUlric!.id,
                invocationSpecializationId: invokeUlric!.id,
            },
        ])
        .returning();
    const prayer = (name: string) => ({
        name,
        range: '6m',
        targets: '1',
        duration: '6 Round',
        description: `${name} description`,
    });
    const [battle, strength] = await db
        .insert(blessings)
        .values([
            prayer('Benedizione della Forza'),
            prayer('Benedizione della Battaglia'),
        ])
        .returning();
    await db.insert(cultBlessings).values([
        { cultId: sigmar!.id, blessingId: battle!.id },
        { cultId: sigmar!.id, blessingId: strength!.id },
        { cultId: ulric!.id, blessingId: battle!.id },
    ]);
    const [comet, soulfire, frost] = await db
        .insert(miracles)
        .values([
            { cultId: sigmar!.id, ...prayer('Cometa a Due Code') },
            { cultId: sigmar!.id, ...prayer('Ardente Martello di Sigmar') },
            { cultId: ulric!.id, ...prayer('Brina Gelida') },
        ])
        .returning();

    const [race] = await db
        .insert(races)
        .values({
            name: 'Umano',
            fate: 2,
            resilience: 1,
            extraPoints: 3,
            movement: 4,
            woundsUseStrength: true,
        })
        .returning();
    const [tier] = await db
        .insert(tiers)
        .values({ name: 'Argento', order: 1 })
        .returning();
    const userId = randomUUID();
    const [user] = await db.insert(users).values({ userId }).returning();
    const [character] = await db
        .insert(characters)
        .values({
            userId: user!.id,
            name: 'Anna',
            raceId: race!.id,
            tierId: tier!.id,
            standing: 1,
            movement: 4,
            healthCurrent: 10,
            fate: 2,
            fortuneCurrent: 2,
            resilience: 1,
            resolveCurrent: 1,
        })
        .returning();

    return {
        userId,
        characterId: character!.id,
        spec: {
            blessSigmar: blessSigmar!.id,
            invokeSigmar: invokeSigmar!.id,
            invokeUlric: invokeUlric!.id,
        },
        miracle: {
            comet: comet!.id,
            soulfire: soulfire!.id,
            frost: frost!.id,
        },
    };
}

let s: Seed;

beforeEach(async () => {
    s = await seed();
});

async function giveTalent(specializationId: number) {
    await db
        .insert(characterTalents)
        .values({ characterId: s.characterId, specializationId });
}

async function takeTalent(specializationId: number) {
    await db
        .delete(characterTalents)
        .where(
            and(
                eq(characterTalents.characterId, s.characterId),
                eq(characterTalents.specializationId, specializationId),
            ),
        );
}

async function faith() {
    const owned = await db.query.characterTalents.findMany({
        where: eq(characterTalents.characterId, s.characterId),
    });
    return await service.findForCharacter(
        s.characterId,
        owned.map((t) => t.specializationId),
    );
}

describe('faith', () => {
    it('is null without the talents', async () => {
        expect(await faith()).toBeNull();
    });

    it('gives all the blessings of the cult of Benedizione, by name', async () => {
        await giveTalent(s.spec.blessSigmar);

        const result = await faith();

        expect(result?.invocation).toBeNull();
        expect(result?.blessing?.cult.name).toBe('Sigmar');
        expect(result?.blessing?.blessings.map((b) => b.name)).toEqual([
            'Benedizione della Battaglia',
            'Benedizione della Forza',
        ]);
    });

    it('adds and removes the miracles of the cult of Invocazione', async () => {
        await giveTalent(s.spec.invokeSigmar);

        await service.addMiracle(s.userId, s.miracle.comet);

        expect(
            (await faith())?.invocation?.miracles.map((m) => m.name),
        ).toEqual(['Cometa a Due Code']);
        const available = await service.findAvailableMiracles(s.userId);
        expect(available).toEqual([
            expect.objectContaining({
                name: 'Ardente Martello di Sigmar',
                cost: 100,
            }),
        ]);

        await service.removeMiracle(s.userId, s.miracle.comet);

        expect((await faith())?.invocation?.miracles).toEqual([]);
    });

    it('rejects miracles of another cult, twice the same, or without Invocazione', async () => {
        await expect(
            service.addMiracle(s.userId, s.miracle.comet),
        ).rejects.toThrow(InvocationMissingError);

        await giveTalent(s.spec.invokeSigmar);
        await expect(
            service.addMiracle(s.userId, s.miracle.frost),
        ).rejects.toThrow(MiracleOfAnotherCultError);

        await service.addMiracle(s.userId, s.miracle.comet);
        await expect(
            service.addMiracle(s.userId, s.miracle.comet),
        ).rejects.toThrow(MiracleAlreadyOwnedError);
    });

    it('hides the miracles while Invocazione is lost, and shows them again', async () => {
        await giveTalent(s.spec.invokeSigmar);
        await service.addMiracle(s.userId, s.miracle.comet);

        await takeTalent(s.spec.invokeSigmar);
        expect(await faith()).toBeNull();
        const stored = await db.query.characterMiracles.findMany({
            where: eq(characterMiracles.characterId, s.characterId),
        });
        expect(stored).toHaveLength(1);

        await giveTalent(s.spec.invokeSigmar);
        expect(
            (await faith())?.invocation?.miracles.map((m) => m.name),
        ).toEqual(['Cometa a Due Code']);
    });

    it('shows only the miracles of the cult of the current Invocazione', async () => {
        await giveTalent(s.spec.invokeSigmar);
        await service.addMiracle(s.userId, s.miracle.comet);
        await takeTalent(s.spec.invokeSigmar);
        await giveTalent(s.spec.invokeUlric);

        const result = await faith();

        expect(result?.invocation?.cult.name).toBe('Ulric');
        expect(result?.invocation?.miracles).toEqual([]);
    });
});
