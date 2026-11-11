import type { Db } from '@/db/db.js';
import {
    armour,
    armourQualities,
    characterArmour,
    characterArmourQualities,
    characters,
    itemQualities,
    races,
    tiers,
    users,
} from '@/db/index.js';
import {
    CharacterArmourNotFoundError,
    InvalidArmourError,
} from '@/errors/equipment.errors.js';
import { createArmourRepo } from '@/repository/armour.repo.js';
import { createCharacterArmourRepo } from '@/repository/character-armour.repo.js';
import { createCharactersRepo } from '@/repository/characters.repo.js';
import { createUsersRepo } from '@/repository/users.repo.js';
import {
    type ArmourService,
    createArmourService,
} from '@/service/armour.service.js';
import type { StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import { eq, sql } from 'drizzle-orm';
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
    pushTestSchema,
    stopContainer,
} from '../utils/container.db.js';

let container: StartedPostgreSqlContainer;
let db: Db;
let pool: Pool;
let service: ArmourService;

beforeAll(async () => {
    const pg = await createPgContainer();
    container = pg.container;
    db = pg.db;
    pool = pg.pool;
    await pushTestSchema(db);

    service = createArmourService(
        createUsersRepo(db),
        createCharactersRepo(db),
        createArmourRepo(db),
        createCharacterArmourRepo(db),
    );
}, 60_000);

afterAll(async () => {
    await closePool(pool);
    await stopContainer(container);
});

afterEach(async () => {
    await db.execute(sql`
        TRUNCATE TABLE
            character_armour_qualities, character_armour, armour_qualities,
            armour, item_qualities, characters, races, tiers, users
        RESTART IDENTITY CASCADE
    `);
});

type Seed = Awaited<ReturnType<typeof seed>>;

/** A user with an active character, the qualities and the Usbergo of the catalogue. */
async function seed() {
    const userId = await addUserWithCharacter('Hans');

    const [flexible, sturdy, defensive] = await db
        .insert(itemQualities)
        .values([
            {
                name: 'Flessibile',
                kind: 'quality',
                appliesTo: 'armour',
                description: 'F',
            },
            {
                name: 'Durevole',
                kind: 'quality',
                graded: true,
                appliesTo: 'any',
                description: 'D',
            },
            {
                name: 'Difensiva',
                kind: 'quality',
                appliesTo: 'weapon',
                description: 'Di',
            },
        ])
        .returning();
    const [hauberk] = await db
        .insert(armour)
        .values({
            name: 'Usbergo',
            group: 'Maglia',
            coversArms: true,
            coversBody: true,
            ap: 2,
            encumbrance: 3,
            priceGold: 3,
            availability: 'Comune',
        })
        .returning();
    await db
        .insert(armourQualities)
        .values({ armourId: hauberk!.id, qualityId: flexible!.id });
    return {
        userId,
        hauberkId: hauberk!.id,
        q: {
            flexible: flexible!.id,
            sturdy: sturdy!.id,
            defensive: defensive!.id,
        },
    };
}

let raceId: number | undefined;
let tierId: number | undefined;

async function addUserWithCharacter(name: string): Promise<string> {
    if (raceId === undefined || tierId === undefined) {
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
        raceId = race!.id;
        tierId = tier!.id;
    }
    const userId = randomUUID();
    const [user] = await db.insert(users).values({ userId }).returning();
    await db.insert(characters).values({
        userId: user!.id,
        name,
        raceId,
        tierId,
        standing: 1,
        movement: 4,
        healthCurrent: 10,
        healthMax: 10,
        fateCurrent: 2,
        fateMax: 2,
        fortuneCurrent: 2,
        fortuneMax: 2,
        resilienceCurrent: 1,
        resilienceMax: 1,
        resolveCurrent: 1,
        resolveMax: 1,
    });
    return userId;
}

async function storedArmour(id: number) {
    return await db.query.characterArmour.findFirst({
        where: eq(characterArmour.id, id),
        with: { qualities: { orderBy: (q, { asc }) => asc(q.id) } },
    });
}

describe('armour', () => {
    let s: Seed;

    beforeEach(async () => {
        raceId = undefined;
        tierId = undefined;
        s = await seed();
    });

    it('lists the catalogue and the qualities armour can have', async () => {
        const [hauberk] = await service.findCatalogue();
        const qualities = await service.findQualities();

        expect(hauberk).toMatchObject({
            name: 'Usbergo',
            coversArms: true,
            ap: 2,
        });
        expect(hauberk!.qualities.map((q) => q.name)).toEqual(['Flessibile']);
        expect(qualities.map((q) => q.name)).toEqual([
            'Durevole',
            'Flessibile',
        ]);
    });

    it('copies a catalogue armour with its qualities', async () => {
        const { id } = await service.addFromCatalogue(s.userId, s.hauberkId);

        expect(await storedArmour(id)).toMatchObject({
            armourId: s.hauberkId,
            name: 'Usbergo',
            coversHead: false,
            coversArms: true,
            coversBody: true,
            ap: 2,
            priceGold: 3,
            qualities: [expect.objectContaining({ qualityId: s.q.flexible })],
        });
    });

    it('adds it not worn, then lets the user wear it', async () => {
        const { id } = await service.addFromCatalogue(s.userId, s.hauberkId);
        expect(await storedArmour(id)).toMatchObject({ worn: false });

        await service.update(s.userId, id, { worn: true });

        expect(await storedArmour(id)).toMatchObject({ worn: true, ap: 2 });
    });

    it('lets the copy change without touching the catalogue', async () => {
        const { id } = await service.addFromCatalogue(s.userId, s.hauberkId);

        await service.update(s.userId, id, {
            ap: 1,
            coversHead: true,
            qualities: [{ qualityId: s.q.sturdy, grade: 2 }],
        });

        expect(await storedArmour(id)).toMatchObject({
            ap: 1,
            coversHead: true,
            qualities: [
                expect.objectContaining({ qualityId: s.q.sturdy, grade: 2 }),
            ],
        });
        const [catalogue] = await service.findCatalogue();
        expect(catalogue).toMatchObject({ ap: 2, coversHead: false });
    });

    it('keeps the copy as a custom armour when the catalogue one is deleted', async () => {
        const { id } = await service.addFromCatalogue(s.userId, s.hauberkId);

        await db.delete(armour).where(eq(armour.id, s.hauberkId));

        expect(await storedArmour(id)).toMatchObject({ armourId: null });
    });

    it('adds a custom armour', async () => {
        const { id } = await service.addCustom(s.userId, {
            name: 'Elmo del nonno',
            group: 'Piastre',
            coversHead: true,
            ap: 2,
            penalty: '-10 Percepire',
        });

        expect(await storedArmour(id)).toMatchObject({
            armourId: null,
            coversHead: true,
            coversBody: false,
            penalty: '-10 Percepire',
        });
    });

    it('rejects a weapon quality or no location', async () => {
        await expect(
            service.addCustom(s.userId, {
                name: 'Corazza',
                group: 'Piastre',
                coversBody: true,
                ap: 2,
                qualities: [{ qualityId: s.q.defensive }],
            }),
        ).rejects.toThrow(InvalidArmourError);
        await expect(
            service.addCustom(s.userId, {
                name: 'Niente',
                group: 'Piastre',
                ap: 2,
            }),
        ).rejects.toThrow(InvalidArmourError);
    });

    it('removes an armour and its qualities', async () => {
        const { id } = await service.addFromCatalogue(s.userId, s.hauberkId);

        await service.remove(s.userId, id);

        expect(await storedArmour(id)).toBeUndefined();
        expect(await db.select().from(characterArmourQualities)).toEqual([]);
    });

    it('does not touch the armour of another user', async () => {
        const { id } = await service.addFromCatalogue(s.userId, s.hauberkId);
        const other = await addUserWithCharacter('Franz');

        await expect(service.remove(other, id)).rejects.toThrow(
            CharacterArmourNotFoundError,
        );
        await expect(service.update(other, id, { ap: 9 })).rejects.toThrow(
            CharacterArmourNotFoundError,
        );
        expect(await storedArmour(id)).toMatchObject({ ap: 2 });
    });
});
