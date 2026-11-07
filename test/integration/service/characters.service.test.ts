import type { Db } from '@/db/db.js';
import {
    careerStatus,
    careers,
    characteristics,
    characters,
    classes,
    raceCharacteristics,
    races,
    tiers,
    users,
} from '@/db/index.js';
import { CareerNotFoundError } from '@/errors/careers.errors.js';
import {
    ActiveCharacterExistsError,
    CharacterNameTakenError,
    InvalidCharacterCreationError,
} from '@/errors/characters.errors.js';
import { RaceNotFoundError } from '@/errors/races.errors.js';
import { UserNotFoundError } from '@/errors/users.errors.js';
import { createCareersRepo } from '@/repository/careers.repo.js';
import { createCharactersRepo } from '@/repository/characters.repo.js';
import { createRaceRepo } from '@/repository/race.repo.js';
import { createUsersRepo } from '@/repository/users.repo.js';
import { createCharacterCreationService } from '@/service/character-creation.service.js';
import {
    type CharactersService,
    type CreateCharacterInput,
    createCharactersService,
} from '@/service/characters.service.js';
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
let service: CharactersService;

beforeAll(async () => {
    const pg = await createPgContainer();
    container = pg.container;
    db = pg.db;
    pool = pg.pool;

    await pushTestSchema(db);

    const careersRepo = createCareersRepo(db);
    service = createCharactersService(
        createUsersRepo(db),
        createCharactersRepo(db),
        careersRepo,
        createCharacterCreationService(createRaceRepo(db), careersRepo),
    );
}, 60_000);

afterAll(async () => {
    await closePool(pool);
    await stopContainer(container);
});

afterEach(async () => {
    await db.execute(sql`
        TRUNCATE TABLE
            character_characteristics, character_career, characters, users,
            race_characteristics, races, career_status, careers, classes,
            characteristics, tiers
        RESTART IDENTITY CASCADE
    `);
});

/** race values different from the default 20, to tell them apart */
const RACE_VALUES: Record<string, number> = {
    Forza: 30,
    Resistenza: 40,
    Volontà: 25,
};

const CHARACTERISTIC_NAMES = [
    'Abilità di Combattimento',
    'Abilità Balistica',
    'Forza',
    'Resistenza',
    'Iniziativa',
    'Agilità',
    'Destrezza',
    'Intelligenza',
    'Volontà',
    'Socialità',
];

type Seed = Awaited<ReturnType<typeof seed>>;

/** A registered user, a race with its characteristics and a career. */
async function seed(options: { woundsUseStrength?: boolean } = {}) {
    const userId = randomUUID();
    await db.insert(users).values({ userId });

    const [silver] = await db
        .insert(tiers)
        .values([{ name: 'Argento', order: 1 }])
        .returning();
    const chars = await db
        .insert(characteristics)
        .values(CHARACTERISTIC_NAMES.map((name, order) => ({ name, order })))
        .returning();
    const charId = (name: string) => chars.find((c) => c.name === name)!.id;

    const [race] = await db
        .insert(races)
        .values({
            name: 'Umano',
            fate: 2,
            resilience: 1,
            extraPoints: 3,
            movement: 4,
            woundsUseStrength: options.woundsUseStrength ?? true,
        })
        .returning();
    const raceId = race!.id;
    await db.insert(raceCharacteristics).values(
        chars.map((c) => ({
            raceId,
            characteristicId: c.id,
            modifier: RACE_VALUES[c.name] ?? 20,
        })),
    );
    const [warriors] = await db
        .insert(classes)
        .values({ name: 'Guerrieri' })
        .returning();
    const [soldier] = await db
        .insert(careers)
        .values({ name: 'Soldato', classId: warriors!.id })
        .returning();
    const careerId = soldier!.id;
    await db.insert(careerStatus).values({
        careerId,
        level: 1,
        tierId: silver!.id,
        standing: 2,
        name: 'Recluta',
    });

    return {
        userId,
        raceId,
        careerId,
        tierId: silver!.id,
        charId,
    };
}

/** A valid creation for the seeded race and career. */
function validInput(s: Seed): CreateCharacterInput {
    return {
        name: 'Hans',
        raceId: s.raceId,
        careerId: s.careerId,
    };
}

async function findCharacter(userId: string) {
    const user = await db.query.users.findFirst({
        where: eq(users.userId, userId),
    });
    return db.query.characters.findFirst({
        where: eq(characters.userId, user!.id),
        with: {
            characteristics: true,
            careers: true,
        },
    });
}

describe('createCharacter', () => {
    let s: Seed;

    beforeEach(async () => {
        s = await seed();
    });

    it('creates the character with the computed values', async () => {
        await service.createCharacter(s.userId, validInput(s));

        const character = await findCharacter(s.userId);
        expect(character).toMatchObject({
            name: 'Hans',
            active: true,
            raceId: s.raceId,
            movement: 4,
            // SB 3 + 2 × TB 4 + WPB 2
            healthCurrent: 13,
            healthMax: 13,
            // race values: the extra points are kept apart
            fateCurrent: 2,
            fateMax: 2,
            fortune: 2,
            resilienceCurrent: 1,
            resilienceMax: 1,
            resolve: 1,
            extraPoints: 3,
            tierId: s.tierId,
            standing: 2,
            expActual: 0,
            moneyGold: 0,
        });
        expect(character!.characteristics).toHaveLength(10);
        expect(
            character!.characteristics.find(
                (c) => c.characteristicId === s.charId('Resistenza'),
            ),
        ).toMatchObject({ value: 40, advancement: 0 });
        expect(character!.careers).toEqual([
            expect.objectContaining({
                careerId: s.careerId,
                level: 1,
                order: 1,
            }),
        ]);
    });

    it('starts every characteristic at the race value', async () => {
        await service.createCharacter(s.userId, validInput(s));

        const { characteristics: owned } = (await findCharacter(s.userId))!;
        const value = (name: string) =>
            owned.find((c) => c.characteristicId === s.charId(name))?.value;
        expect(value('Forza')).toBe(30);
        expect(value('Volontà')).toBe(25);
        expect(value('Agilità')).toBe(20);
    });

    it('starts every characteristic without advances', async () => {
        await service.createCharacter(s.userId, validInput(s));

        const { characteristics: owned } = (await findCharacter(s.userId))!;
        expect(owned.every((c) => c.advancement === 0)).toBe(true);
    });

    it('trims the name', async () => {
        await service.createCharacter(s.userId, {
            ...validInput(s),
            name: '  Hans  ',
        });

        expect((await findCharacter(s.userId))!.name).toBe('Hans');
    });

    it('throws when the user is not registered', async () => {
        await expect(
            service.createCharacter(randomUUID(), validInput(s)),
        ).rejects.toThrow(UserNotFoundError);
    });

    it('throws when the user already has an active character', async () => {
        await service.createCharacter(s.userId, validInput(s));

        await expect(
            service.createCharacter(s.userId, {
                ...validInput(s),
                name: 'Greta',
            }),
        ).rejects.toThrow(ActiveCharacterExistsError);
    });

    it('throws when the name is already used by the user', async () => {
        await service.createCharacter(s.userId, validInput(s));
        await db.update(characters).set({ active: false });

        await expect(
            service.createCharacter(s.userId, validInput(s)),
        ).rejects.toThrow(CharacterNameTakenError);
    });

    it('throws when the race does not exist', async () => {
        await expect(
            service.createCharacter(s.userId, {
                ...validInput(s),
                raceId: 999,
            }),
        ).rejects.toThrow(RaceNotFoundError);
    });

    it('throws when the career does not exist', async () => {
        await expect(
            service.createCharacter(s.userId, {
                ...validInput(s),
                careerId: 999,
            }),
        ).rejects.toThrow(CareerNotFoundError);
    });

    it('rejects a blank name', async () => {
        const creation = service.createCharacter(s.userId, {
            ...validInput(s),
            name: '   ',
        });

        await expect(creation).rejects.toThrow(InvalidCharacterCreationError);
        await expect(creation).rejects.toThrow('name is empty');
        expect(await findCharacter(s.userId)).toBeUndefined();
    });
});

describe('createCharacter wounds', () => {
    it('skips the strength bonus when the race does not use it', async () => {
        const s = await seed({ woundsUseStrength: false });

        await service.createCharacter(s.userId, validInput(s));

        // 2 × TB 4 + WPB 2
        const character = await findCharacter(s.userId);
        expect(character).toMatchObject({ healthMax: 10, healthCurrent: 10 });
    });
});
