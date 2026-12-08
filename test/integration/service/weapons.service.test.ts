import type { Db } from '@/db/db.js';
import {
    characterWeaponQualities,
    characterWeapons,
    characters,
    itemQualities,
    races,
    tiers,
    users,
    weaponQualities,
    weapons,
} from '@/db/index.js';
import { ActiveCharacterNotFoundError } from '@/errors/characters.errors.js';
import {
    CharacterWeaponNotFoundError,
    InvalidWeaponError,
} from '@/errors/equipment.errors.js';
import { createCharacterWeaponsRepo } from '@/repository/character-weapons.repo.js';
import { createCharactersRepo } from '@/repository/characters.repo.js';
import { createUsersRepo } from '@/repository/users.repo.js';
import { createWeaponsRepo } from '@/repository/weapons.repo.js';
import {
    type WeaponsService,
    createWeaponsService,
} from '@/service/weapons.service.js';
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
    migrateTestSchema,
    stopContainer,
} from '../utils/container.db.js';

let container: StartedPostgreSqlContainer;
let db: Db;
let pool: Pool;
let service: WeaponsService;

beforeAll(async () => {
    const pg = await createPgContainer();
    container = pg.container;
    db = pg.db;
    pool = pg.pool;
    await migrateTestSchema(db);

    service = createWeaponsService(
        createUsersRepo(db),
        createCharactersRepo(db),
        createWeaponsRepo(db),
        createCharacterWeaponsRepo(db),
    );
}, 60_000);

afterAll(async () => {
    await closePool(pool);
    await stopContainer(container);
});

afterEach(async () => {
    await db.execute(sql`
        TRUNCATE TABLE
            character_weapon_qualities, character_weapons, weapon_qualities,
            weapons, item_qualities, characters, races, tiers, users
        RESTART IDENTITY CASCADE
    `);
});

type Seed = Awaited<ReturnType<typeof seed>>;

/** A user with an active character, two qualities and the Scudo of the catalogue. */
async function seed() {
    const userId = await addUserWithCharacter('Hans');

    const [defensive, shieldQuality, sturdy, flexible] = await db
        .insert(itemQualities)
        .values([
            {
                name: 'Difensiva',
                kind: 'quality',
                appliesTo: 'weapon',
                description: 'D',
            },
            {
                name: 'Scudo',
                kind: 'quality',
                graded: true,
                appliesTo: 'weapon',
                description: 'S',
            },
            {
                name: 'Durevole',
                kind: 'quality',
                graded: true,
                appliesTo: 'any',
                description: 'Du',
            },
            {
                name: 'Flessibile',
                kind: 'quality',
                appliesTo: 'armour',
                description: 'F',
            },
        ])
        .returning();
    const [shield] = await db
        .insert(weapons)
        .values({
            name: 'Scudo',
            group: 'Armi Base',
            kind: 'melee',
            reach: 'Molto Corta',
            damage: 2,
            damageAddsSb: true,
            encumbrance: 1,
            priceGold: 2,
            availability: 'Comune',
        })
        .returning();
    await db.insert(weaponQualities).values([
        { weaponId: shield!.id, qualityId: shieldQuality!.id, grade: 2 },
        { weaponId: shield!.id, qualityId: defensive!.id },
    ]);
    return {
        userId,
        shieldId: shield!.id,
        q: {
            defensive: defensive!.id,
            shield: shieldQuality!.id,
            sturdy: sturdy!.id,
            flexible: flexible!.id,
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
        fate: 2,
        fortuneCurrent: 2,
        resilience: 1,
        resolveCurrent: 1,
    });
    return userId;
}

async function storedWeapon(id: number) {
    return await db.query.characterWeapons.findFirst({
        where: eq(characterWeapons.id, id),
        with: { qualities: { orderBy: (q, { asc }) => asc(q.id) } },
    });
}

describe('weapons', () => {
    let s: Seed;

    beforeEach(async () => {
        raceId = undefined;
        tierId = undefined;
        s = await seed();
    });

    it('lists the catalogue with the qualities in the manual order', async () => {
        const [shield] = await service.findCatalogue();

        expect(shield).toMatchObject({ name: 'Scudo', encumbrance: 1 });
        expect(shield!.qualities.map((q) => [q.name, q.grade])).toEqual([
            ['Scudo', 2],
            ['Difensiva', null],
        ]);
    });

    it('lists the qualities a weapon can have (not the armour ones)', async () => {
        const qualities = await service.findQualities();

        expect(qualities.map((q) => q.name)).toEqual([
            'Difensiva',
            'Durevole',
            'Scudo',
        ]);
    });

    it('copies a catalogue weapon with its qualities', async () => {
        const { id } = await service.addFromCatalogue(s.userId, s.shieldId);

        const weapon = await storedWeapon(id);
        expect(weapon).toMatchObject({
            weaponId: s.shieldId,
            name: 'Scudo',
            reach: 'Molto Corta',
            damage: 2,
            damageAddsSb: true,
            priceGold: 2,
        });
        expect(weapon!.qualities.map((q) => [q.qualityId, q.grade])).toEqual([
            [s.q.shield, 2],
            [s.q.defensive, null],
        ]);
    });

    it('adds it not wielded, then lets the user wield it', async () => {
        const { id } = await service.addFromCatalogue(s.userId, s.shieldId);
        expect(await storedWeapon(id)).toMatchObject({ wielded: false });

        await service.update(s.userId, id, { wielded: true });

        expect(await storedWeapon(id)).toMatchObject({
            wielded: true,
            damage: 2,
        });
    });

    it('lets the copy change without touching the catalogue', async () => {
        const { id } = await service.addFromCatalogue(s.userId, s.shieldId);

        await service.update(s.userId, id, {
            name: 'Scudo di famiglia',
            damage: 1,
            qualities: [
                { qualityId: s.q.shield, grade: 2 },
                { qualityId: s.q.sturdy, grade: 1 },
            ],
        });

        const weapon = await storedWeapon(id);
        expect(weapon).toMatchObject({ name: 'Scudo di famiglia', damage: 1 });
        expect(weapon!.qualities.map((q) => [q.qualityId, q.grade])).toEqual([
            [s.q.shield, 2],
            [s.q.sturdy, 1],
        ]);
        const [catalogue] = await service.findCatalogue();
        expect(catalogue).toMatchObject({ name: 'Scudo', damage: 2 });
        expect(catalogue!.qualities).toHaveLength(2);
    });

    it('keeps the copy as a custom weapon when the catalogue one is deleted', async () => {
        const { id } = await service.addFromCatalogue(s.userId, s.shieldId);

        await db.delete(weapons).where(eq(weapons.id, s.shieldId));

        expect(await storedWeapon(id)).toMatchObject({
            weaponId: null,
            name: 'Scudo',
        });
    });

    it('adds a custom ranged weapon', async () => {
        const { id } = await service.addCustom(s.userId, {
            name: 'Fionda del nonno',
            group: 'Frombole',
            kind: 'ranged',
            range: 'BF×3',
            damage: 6,
            qualities: [{ qualityId: s.q.sturdy, grade: 2 }],
        });

        expect(await storedWeapon(id)).toMatchObject({
            weaponId: null,
            kind: 'ranged',
            reach: null,
            range: 'BF×3',
            damage: 6,
            damageAddsSb: false,
            qualities: [expect.objectContaining({ grade: 2 })],
        });
    });

    it('switching the kind clears the reach', async () => {
        const { id } = await service.addFromCatalogue(s.userId, s.shieldId);

        await service.update(s.userId, id, { kind: 'ranged', range: 'BF×2' });

        expect(await storedWeapon(id)).toMatchObject({
            kind: 'ranged',
            reach: null,
            range: 'BF×2',
        });
    });

    it('rejects an armour quality', async () => {
        await expect(
            service.addCustom(s.userId, {
                name: 'Spada',
                group: 'Armi Base',
                kind: 'melee',
                qualities: [{ qualityId: s.q.flexible }],
            }),
        ).rejects.toThrow(InvalidWeaponError);
    });

    it('removes a weapon and its qualities', async () => {
        const { id } = await service.addFromCatalogue(s.userId, s.shieldId);

        await service.remove(s.userId, id);

        expect(await storedWeapon(id)).toBeUndefined();
        expect(await db.select().from(characterWeaponQualities)).toEqual([]);
    });

    it('does not touch the weapons of another user', async () => {
        const { id } = await service.addFromCatalogue(s.userId, s.shieldId);
        const other = await addUserWithCharacter('Franz');

        await expect(service.remove(other, id)).rejects.toThrow(
            CharacterWeaponNotFoundError,
        );
        await expect(service.update(other, id, { damage: 9 })).rejects.toThrow(
            CharacterWeaponNotFoundError,
        );
        expect(await storedWeapon(id)).toMatchObject({ damage: 2 });
    });

    it('needs an active character', async () => {
        const userId = randomUUID();
        await db.insert(users).values({ userId });

        await expect(
            service.addFromCatalogue(userId, s.shieldId),
        ).rejects.toThrow(ActiveCharacterNotFoundError);
    });
});
