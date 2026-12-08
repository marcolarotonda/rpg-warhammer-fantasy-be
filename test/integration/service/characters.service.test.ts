import type { Db } from '@/db/db.js';
import {
    abilities,
    abilitySpecializations,
    careerStatus,
    careers,
    characterAbilities,
    characterCareers,
    characterCharacteristics,
    characterTalents,
    characterWeaponQualities,
    characterWeapons,
    characteristics,
    characters,
    classes,
    itemQualities,
    raceCharacteristics,
    races,
    talentSpecializations,
    talents,
    tiers,
    users,
} from '@/db/index.js';
import {
    CareerLevelNotFoundError,
    CareerNotFoundError,
    OnlyCareerNotRemovableError,
} from '@/errors/careers.errors.js';
import {
    AbilityAlreadyOwnedError,
    AbilityNotAddableError,
    AbilityNotOwnedError,
    AbilityNotRemovableError,
    ActiveCharacterExistsError,
    ActiveCharacterNotFoundError,
    CharacterNameTakenError,
    CharacteristicNotFoundError,
    InitiativeCharacteristicMissingError,
    InvalidCharacterCreationError,
    ItemNameTakenError,
    ItemNotFoundError,
    TalentAlreadyOwnedError,
    TalentNotAddableError,
    TalentNotOwnedError,
} from '@/errors/characters.errors.js';
import { RaceNotFoundError } from '@/errors/races.errors.js';
import { UserNotFoundError } from '@/errors/users.errors.js';
import { createAbilitiesRepo } from '@/repository/abilities.repo.js';
import { createCareersRepo } from '@/repository/careers.repo.js';
import { createCharacterMiraclesRepo } from '@/repository/character-miracles.repo.js';
import { createCharacterSpellsRepo } from '@/repository/character-spells.repo.js';
import { createCharactersRepo } from '@/repository/characters.repo.js';
import { createFaithRepo } from '@/repository/faith.repo.js';
import { createInitiativeRepo } from '@/repository/initiative.repo.js';
import { createMagicRepo } from '@/repository/magic.repo.js';
import { createRaceRepo } from '@/repository/race.repo.js';
import { createTalentsRepo } from '@/repository/talents.repo.js';
import { createUsersRepo } from '@/repository/users.repo.js';
import { createCharacterCreationService } from '@/service/character-creation.service.js';
import {
    type CharactersService,
    type CreateCharacterInput,
    createCharactersService,
} from '@/service/characters.service.js';
import { createFaithService } from '@/service/faith.service.js';
import { createInitiativeEventsService } from '@/service/initiative-events.service.js';
import {
    type InitiativeService,
    createInitiativeService,
} from '@/service/initiative.service.js';
import { createMagicService } from '@/service/magic.service.js';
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
let service: CharactersService;
let initiativeService: InitiativeService;
/** The random draws of the initiative dice, used in order. */
let draws: number[] = [];

beforeAll(async () => {
    const pg = await createPgContainer();
    container = pg.container;
    db = pg.db;
    pool = pg.pool;

    await migrateTestSchema(db);

    const careersRepo = createCareersRepo(db);
    service = createCharactersService(
        createUsersRepo(db),
        createCharactersRepo(db),
        careersRepo,
        createAbilitiesRepo(db),
        createTalentsRepo(db),
        createCharacterCreationService(createRaceRepo(db), careersRepo),
        createFaithService(
            createUsersRepo(db),
            createCharactersRepo(db),
            createFaithRepo(db),
            createCharacterMiraclesRepo(db),
        ),
        createMagicService(
            createUsersRepo(db),
            createCharactersRepo(db),
            createMagicRepo(db),
            createCharacterSpellsRepo(db),
        ),
    );
    initiativeService = createInitiativeService(
        db,
        createInitiativeRepo(db),
        createCharactersRepo(db),
        createInitiativeEventsService(),
        () => {
            const draw = draws.shift();
            if (draw === undefined) throw new Error('unexpected roll');
            return draw;
        },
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
            weapons, character_armour_qualities, character_armour,
            armour_qualities, armour, item_qualities,
            character_items, character_abilities, character_talent,
            character_characteristics,
            character_career, characters, users,
            race_characteristics, races, career_status, careers, classes,
            ability_specializations, abilities,
            talent_specializations, talents, characteristics, tiers,
            initiative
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
        classId: warriors!.id,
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
            // race values: the extra points are kept apart
            fate: 2,
            fortuneCurrent: 2,
            resilience: 1,
            resolveCurrent: 1,
            extraPoints: 3,
            tierId: s.tierId,
            standing: 2,
            expActual: 0,
            expSpent: 0,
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
        const sheet = await service.findActiveByUserId(s.userId);
        expect(sheet).toMatchObject({ healthMax: 10, healthCurrent: 10 });
    });
});

describe('findActiveByUserId', () => {
    let s: Seed;

    beforeEach(async () => {
        s = await seed();
    });

    it('returns the sheet of the active character', async () => {
        await service.createCharacter(s.userId, validInput(s));

        const sheet = await service.findActiveByUserId(s.userId);

        expect(sheet).toMatchObject({
            name: 'Hans',
            race: { id: s.raceId, name: 'Umano', woundsUseStrength: true },
            career: {
                id: s.careerId,
                name: 'Soldato',
                class: { id: s.classId, name: 'Guerrieri' },
                level: 1,
                levelName: 'Recluta',
            },
            tier: { id: s.tierId, name: 'Argento' },
            standing: 2,
            movement: 4,
            healthCurrent: 13,
            healthMax: 13,
            fate: 2,
            fortuneCurrent: 2,
            fortuneMax: 2,
            resilience: 1,
            resolveCurrent: 1,
            resolveMax: 1,
            extraPoints: 3,
            expActual: 0,
            expSpent: 0,
            moneyGold: 0,
            moneySilver: 0,
            moneyCopper: 0,
        });
    });

    it('lists the characteristics in their order', async () => {
        await service.createCharacter(s.userId, validInput(s));

        const { characteristics: list } = await service.findActiveByUserId(
            s.userId,
        );

        expect(list.map((c) => c.name)).toEqual(CHARACTERISTIC_NAMES);
        expect(list.find((c) => c.name === 'Resistenza')).toEqual({
            id: s.charId('Resistenza'),
            name: 'Resistenza',
            value: 40,
            talentBonus: 0,
            talentBonusSource: null,
            advancement: 0,
        });
    });

    it('returns the last career taken, with the name of its level', async () => {
        await service.createCharacter(s.userId, validInput(s));
        const [bravo] = await db
            .insert(careers)
            .values({ name: 'Bravaccio', classId: s.classId })
            .returning();
        await db.insert(careerStatus).values([
            {
                careerId: bravo!.id,
                level: 1,
                tierId: s.tierId,
                standing: 1,
                name: 'Teppista',
            },
            {
                careerId: bravo!.id,
                level: 2,
                tierId: s.tierId,
                standing: 2,
                name: 'Bravaccio',
            },
        ]);
        const [character] = await db.select().from(characters);
        await db.insert(characterCareers).values({
            characterId: character!.id,
            careerId: bravo!.id,
            level: 2,
            order: 2,
        });

        const { career } = await service.findActiveByUserId(s.userId);

        expect(career).toEqual({
            id: bravo!.id,
            name: 'Bravaccio',
            class: { id: s.classId, name: 'Guerrieri' },
            level: 2,
            levelName: 'Bravaccio',
        });
    });

    it('throws when the user has no character', async () => {
        await expect(service.findActiveByUserId(s.userId)).rejects.toThrow(
            ActiveCharacterNotFoundError,
        );
    });

    it('throws when the character is not active', async () => {
        await service.createCharacter(s.userId, validInput(s));
        await db.update(characters).set({ active: false });

        await expect(service.findActiveByUserId(s.userId)).rejects.toThrow(
            ActiveCharacterNotFoundError,
        );
    });

    it('does not return the character of another user', async () => {
        await service.createCharacter(s.userId, validInput(s));
        const otherUser = randomUUID();
        await db.insert(users).values({ userId: otherUser });

        await expect(service.findActiveByUserId(otherUser)).rejects.toThrow(
            ActiveCharacterNotFoundError,
        );
    });

    it('throws when the user is not registered', async () => {
        await expect(service.findActiveByUserId(randomUUID())).rejects.toThrow(
            UserNotFoundError,
        );
    });
});

describe('findActiveByUserId abilities and talents', () => {
    let s: Seed;
    let characterId: number;

    beforeEach(async () => {
        s = await seed();
        await service.createCharacter(s.userId, validInput(s));
        const [character] = await db.select().from(characters);
        characterId = character!.id;
    });

    async function seedAbility(
        name: string,
        characteristic: string,
        specialization: string | null = null,
    ) {
        const [ability] = await db
            .insert(abilities)
            .values({
                name,
                basic: specialization === null,
                group: specialization !== null,
                characteristicId: s.charId(characteristic),
            })
            .returning();
        const [spec] = await db
            .insert(abilitySpecializations)
            .values({ abilityId: ability!.id, name: specialization })
            .returning();
        return { abilityId: ability!.id, id: spec!.id };
    }

    it('returns the owned abilities, sorted, with their value', async () => {
        const melee = await seedAbility(
            'Mischia',
            'Abilità di Combattimento',
            'Base',
        );
        const athletics = await seedAbility('Atletica', 'Agilità');
        await db
            .update(characterCharacteristics)
            .set({ advancement: 5 })
            .where(
                eq(
                    characterCharacteristics.characteristicId,
                    s.charId('Abilità di Combattimento'),
                ),
            );
        await db.insert(characterAbilities).values([
            { characterId, specializationId: melee.id, advancement: 10 },
            { characterId, specializationId: athletics.id, advancement: 0 },
        ]);

        const { abilities: list } = await service.findActiveByUserId(s.userId);

        expect(list).toEqual([
            {
                id: athletics.id,
                abilityId: athletics.abilityId,
                name: 'Atletica',
                specialization: null,
                basic: true,
                group: false,
                characteristic: { id: s.charId('Agilità'), name: 'Agilità' },
                advancement: 0,
                value: 20,
            },
            {
                id: melee.id,
                abilityId: melee.abilityId,
                name: 'Mischia',
                specialization: 'Base',
                basic: false,
                group: true,
                characteristic: {
                    id: s.charId('Abilità di Combattimento'),
                    name: 'Abilità di Combattimento',
                },
                advancement: 10,
                // 20 + 5 characteristic advances + 10 ability advances
                value: 35,
            },
        ]);
    });

    it('returns the owned talents with their max', async () => {
        const [hardy, lucky] = await db
            .insert(talents)
            .values([
                {
                    name: 'Robusto',
                    description: 'Robusto description',
                    group: false,
                    maxType: 'characteristic_bonus',
                    maxCharacteristicId: s.charId('Resistenza'),
                    tests: 'Resistenza',
                },
                {
                    name: 'Fortunato',
                    description: 'Fortunato description',
                    group: false,
                    maxType: 'fixed',
                    maxValue: 1,
                },
            ])
            .returning();
        const specs = await db
            .insert(talentSpecializations)
            .values([
                { talentId: hardy!.id, name: null },
                { talentId: lucky!.id, name: null },
            ])
            .returning();
        await db.insert(characterTalents).values([
            { characterId, specializationId: specs[0]!.id, advancement: 2 },
            { characterId, specializationId: specs[1]!.id, advancement: 1 },
        ]);

        const { talents: list } = await service.findActiveByUserId(s.userId);

        expect(list).toEqual([
            {
                id: specs[1]!.id,
                talentId: lucky!.id,
                name: 'Fortunato',
                specialization: null,
                group: false,
                description: 'Fortunato description',
                tests: null,
                advancement: 1,
                max: { type: 'fixed', value: 1, characteristic: null },
                automatic: '+1 alla Fortuna massima per grado: già incluso',
            },
            {
                id: specs[0]!.id,
                talentId: hardy!.id,
                name: 'Robusto',
                specialization: null,
                group: false,
                description: 'Robusto description',
                tests: 'Resistenza',
                advancement: 2,
                max: {
                    type: 'characteristic_bonus',
                    value: null,
                    characteristic: {
                        id: s.charId('Resistenza'),
                        name: 'Resistenza',
                    },
                },
                automatic: null,
            },
        ]);
    });

    it('lists every ability, the not owned ones with no advances', async () => {
        const athletics = await seedAbility('Atletica', 'Agilità');
        const melee = await seedAbility(
            'Mischia',
            'Abilità di Combattimento',
            'Base',
        );
        const [meleeGeneric] = await db
            .insert(abilitySpecializations)
            .values({ abilityId: melee.abilityId, name: null })
            .returning();
        const cool = await seedAbility('Freddezza', 'Volontà');
        await db
            .insert(characterAbilities)
            .values([
                { characterId, specializationId: melee.id, advancement: 10 },
            ]);

        const { abilities: list } = await service.findActiveByUserId(s.userId);

        expect(list.map((a) => [a.id, a.advancement, a.value])).toEqual([
            [athletics.id, 0, 20],
            // Volontà is a race value: 25
            [cool.id, 0, 25],
            [melee.id, 10, 30],
        ]);
        expect(list.map((a) => a.id)).not.toContain(meleeGeneric!.id);
    });

    it('returns no talents right after the creation', async () => {
        const sheet = await service.findActiveByUserId(s.userId);

        expect(sheet.talents).toEqual([]);
    });
});

describe('abilities added by the user', () => {
    let s: Seed;
    let characterId: number;
    /** specialization ids, by "name (specialization)" */
    let spec: Record<string, number>;

    beforeEach(async () => {
        s = await seed();
        await service.createCharacter(s.userId, validInput(s));
        const [character] = await db.select().from(characters);
        characterId = character!.id;

        const rows = await db
            .insert(abilities)
            .values(
                [
                    { name: 'Atletica', basic: true, group: false },
                    { name: 'Mischia', basic: true, group: true },
                    { name: 'Guarire', basic: false, group: false },
                    { name: 'Lingua', basic: false, group: true },
                ].map((a) => ({ ...a, characteristicId: s.charId('Agilità') })),
            )
            .returning();
        const id = (name: string) => rows.find((r) => r.name === name)!.id;
        const specs = await db
            .insert(abilitySpecializations)
            .values([
                { abilityId: id('Atletica'), name: null },
                { abilityId: id('Mischia'), name: null },
                { abilityId: id('Mischia'), name: 'Scherma' },
                { abilityId: id('Guarire'), name: null },
                { abilityId: id('Lingua'), name: null },
                { abilityId: id('Lingua'), name: 'Bretone' },
            ])
            .returning();
        spec = Object.fromEntries(
            specs.map((sp) => [
                `${rows.find((r) => r.id === sp.abilityId)!.name}${sp.name ? ` (${sp.name})` : ''}`,
                sp.id,
            ]),
        );
    });

    const sheetAbilities = async () =>
        (await service.findActiveByUserId(s.userId)).abilities.map((a) =>
            a.specialization ? `${a.name} (${a.specialization})` : a.name,
        );

    it('puts only the basic abilities on a new sheet', async () => {
        expect(await sheetAbilities()).toEqual(['Atletica', 'Mischia']);
    });

    it('lists what can be added', async () => {
        const available = await service.findAvailableAbilities(s.userId);

        expect(available.map((a) => a.id)).toEqual([
            spec['Guarire'],
            spec['Lingua (Bretone)'],
            spec['Mischia (Scherma)'],
        ]);
    });

    it('adds an ability, which leaves the available list', async () => {
        await service.addAbility(s.userId, spec['Mischia (Scherma)']!);

        const [row] = await db
            .select()
            .from(characterAbilities)
            .where(eq(characterAbilities.characterId, characterId));
        expect(row).toMatchObject({
            specializationId: spec['Mischia (Scherma)'],
            advancement: 0,
        });
        // the generic Mischia stays among the basic abilities
        expect(await sheetAbilities()).toEqual([
            'Atletica',
            'Mischia',
            'Mischia (Scherma)',
        ]);
        const available = await service.findAvailableAbilities(s.userId);
        expect(available.map((a) => a.id)).not.toContain(
            spec['Mischia (Scherma)'],
        );
    });

    it('rejects an ability already owned', async () => {
        await service.addAbility(s.userId, spec['Guarire']!);

        await expect(
            service.addAbility(s.userId, spec['Guarire']!),
        ).rejects.toThrow(AbilityAlreadyOwnedError);
    });

    it('removes an added ability, advances included', async () => {
        await service.addAbility(s.userId, spec['Mischia (Scherma)']!);
        await db
            .update(characterAbilities)
            .set({ advancement: 10 })
            .where(eq(characterAbilities.characterId, characterId));

        await service.removeAbility(s.userId, spec['Mischia (Scherma)']!);

        expect(await sheetAbilities()).toEqual(['Atletica', 'Mischia']);
        const available = await service.findAvailableAbilities(s.userId);
        expect(available.map((a) => a.id)).toContain(spec['Mischia (Scherma)']);
    });

    it('rejects removing an ability not owned', async () => {
        await expect(
            service.removeAbility(s.userId, spec['Guarire']!),
        ).rejects.toThrow(AbilityNotOwnedError);
    });

    it('rejects removing a basic ability', async () => {
        await db.insert(characterAbilities).values({
            characterId,
            specializationId: spec['Atletica']!,
            advancement: 5,
        });

        await expect(
            service.removeAbility(s.userId, spec['Atletica']!),
        ).rejects.toThrow(AbilityNotRemovableError);
        const [row] = await db
            .select()
            .from(characterAbilities)
            .where(eq(characterAbilities.characterId, characterId));
        expect(row).toMatchObject({ advancement: 5 });
    });

    const findOnSheet = async (name: string) =>
        (await service.findActiveByUserId(s.userId)).abilities.find(
            (a) =>
                (a.specialization
                    ? `${a.name} (${a.specialization})`
                    : a.name) === name,
        );

    it('sets the advances of a basic ability, creating its row', async () => {
        await service.updateAbilityAdvancement(s.userId, spec['Atletica']!, 5);

        // characteristic 20 + 5 advances
        expect(await findOnSheet('Atletica')).toMatchObject({
            advancement: 5,
            value: 25,
        });

        await service.updateAbilityAdvancement(s.userId, spec['Atletica']!, 8);

        expect(await findOnSheet('Atletica')).toMatchObject({ advancement: 8 });
        const rows = await db
            .select()
            .from(characterAbilities)
            .where(eq(characterAbilities.characterId, characterId));
        expect(rows).toHaveLength(1);
    });

    it('sets the advances of an added ability', async () => {
        await service.addAbility(s.userId, spec['Guarire']!);

        await service.updateAbilityAdvancement(s.userId, spec['Guarire']!, 10);

        expect(await findOnSheet('Guarire')).toMatchObject({
            advancement: 10,
            value: 30,
        });
    });

    it('rejects the advances of an ability not added', async () => {
        await expect(
            service.updateAbilityAdvancement(s.userId, spec['Guarire']!, 10),
        ).rejects.toThrow(AbilityNotOwnedError);
        expect(await sheetAbilities()).not.toContain('Guarire');
    });

    it('rejects a basic ability', async () => {
        await expect(
            service.addAbility(s.userId, spec['Atletica']!),
        ).rejects.toThrow(AbilityNotAddableError);
    });
});

describe('talents added by the user', () => {
    let s: Seed;
    /** specialization ids, by "name (specialization)" */
    let spec: Record<string, number>;

    beforeEach(async () => {
        s = await seed();
        await service.createCharacter(s.userId, validInput(s));

        const rows = await db
            .insert(talents)
            .values([
                {
                    name: 'Fortunato',
                    description: 'Fortunato description',
                    group: false,
                    maxType: 'fixed',
                    maxValue: 1,
                },
                {
                    name: 'Etichetta (Gruppo)',
                    description: 'Etichetta description',
                    group: true,
                    maxType: 'characteristic_bonus',
                    maxCharacteristicId: s.charId('Agilità'),
                    tests: 'Affascinare',
                },
            ])
            .returning();
        const id = (name: string) => rows.find((r) => r.name === name)!.id;
        const specs = await db
            .insert(talentSpecializations)
            .values([
                { talentId: id('Fortunato'), name: null },
                { talentId: id('Etichetta (Gruppo)'), name: null },
                { talentId: id('Etichetta (Gruppo)'), name: 'Nobiltà' },
            ])
            .returning();
        spec = Object.fromEntries(
            specs.map((r) => [
                [rows.find((t) => t.id === r.talentId)!.name, r.name]
                    .filter(Boolean)
                    .join(' / '),
                r.id,
            ]),
        );
    });

    const sheetTalents = async () =>
        (await service.findActiveByUserId(s.userId)).talents.map((t) => [
            t.name,
            t.specialization,
            t.advancement,
        ]);

    it('lists the addable talents, without the generic row of a group', async () => {
        const available = await service.findAvailableTalents(s.userId);

        expect(available.map((t) => t.id)).toEqual([
            spec['Etichetta (Gruppo) / Nobiltà'],
            spec['Fortunato'],
        ]);
        expect(available[0]).toMatchObject({
            group: true,
            tests: 'Affascinare',
            max: {
                type: 'characteristic_bonus',
                value: null,
                characteristic: { id: s.charId('Agilità'), name: 'Agilità' },
            },
        });
    });

    it('adds a talent taken once, then no longer available', async () => {
        await service.addTalent(
            s.userId,
            spec['Etichetta (Gruppo) / Nobiltà']!,
        );

        expect(await sheetTalents()).toEqual([
            ['Etichetta (Gruppo)', 'Nobiltà', 1],
        ]);
        const available = await service.findAvailableTalents(s.userId);
        expect(available.map((t) => t.id)).toEqual([spec['Fortunato']]);
    });

    it('rejects a talent already owned', async () => {
        await service.addTalent(s.userId, spec['Fortunato']!);

        await expect(
            service.addTalent(s.userId, spec['Fortunato']!),
        ).rejects.toThrow(TalentAlreadyOwnedError);
    });

    it('rejects the generic row of a grouped talent', async () => {
        await expect(
            service.addTalent(s.userId, spec['Etichetta (Gruppo)']!),
        ).rejects.toThrow(TalentNotAddableError);
    });

    it('sets how many times a talent is taken, beyond its max too', async () => {
        await service.addTalent(s.userId, spec['Fortunato']!);

        await service.updateTalentAdvancement(s.userId, spec['Fortunato']!, 3);

        expect(await sheetTalents()).toEqual([['Fortunato', null, 3]]);
    });

    it('rejects the advances of a talent not owned', async () => {
        await expect(
            service.updateTalentAdvancement(s.userId, spec['Fortunato']!, 2),
        ).rejects.toThrow(TalentNotOwnedError);
    });

    it('removes an owned talent', async () => {
        await service.addTalent(s.userId, spec['Fortunato']!);

        await service.removeTalent(s.userId, spec['Fortunato']!);

        expect(await sheetTalents()).toEqual([]);
        await expect(
            service.removeTalent(s.userId, spec['Fortunato']!),
        ).rejects.toThrow(TalentNotOwnedError);
    });
});

describe('Gagliardo', () => {
    let s: Seed;
    let hardy: number;

    beforeEach(async () => {
        s = await seed();
        await service.createCharacter(s.userId, validInput(s));
        const [talent] = await db
            .insert(talents)
            .values({
                name: 'Gagliardo',
                description: 'Gagliardo description',
                group: false,
                maxType: 'characteristic_bonus',
                maxCharacteristicId: s.charId('Resistenza'),
            })
            .returning();
        const [specialization] = await db
            .insert(talentSpecializations)
            .values({ talentId: talent!.id, name: null })
            .returning();
        hardy = specialization!.id;
        await service.updateStats(s.userId, { healthCurrent: 5 });
    });

    const wounds = async () => {
        const sheet = await service.findActiveByUserId(s.userId);
        return [sheet.healthCurrent, sheet.healthMax];
    };

    it('adds TB to the max and the current wounds when taken', async () => {
        await service.addTalent(s.userId, hardy);

        // TB 4
        expect(await wounds()).toEqual([9, 17]);
    });

    it('adds TB for each advance', async () => {
        await service.addTalent(s.userId, hardy);
        await service.updateTalentAdvancement(s.userId, hardy, 3);

        expect(await wounds()).toEqual([17, 25]);
    });

    it('follows the toughness bonus', async () => {
        await service.addTalent(s.userId, hardy);
        await service.updateCharacteristic(s.userId, s.charId('Resistenza'), {
            advancement: 10,
        });

        // TB 4 -> 5: + 2 from the formula, + 1 from Gagliardo
        expect(await wounds()).toEqual([12, 20]);
    });

    it('caps the current wounds when removed', async () => {
        await service.addTalent(s.userId, hardy);
        await service.updateStats(s.userId, { healthCurrent: 16 });

        await service.removeTalent(s.userId, hardy);

        expect(await wounds()).toEqual([13, 13]);
    });
});

describe('Fortunato and Risoluto', () => {
    let s: Seed;
    const spec: Record<string, number> = {};

    beforeEach(async () => {
        s = await seed();
        await service.createCharacter(s.userId, validInput(s));
        for (const name of ['Fortunato', 'Risoluto']) {
            const [talent] = await db
                .insert(talents)
                .values({
                    name,
                    description: `${name} description`,
                    group: false,
                    maxType: 'unlimited',
                })
                .returning();
            const [specialization] = await db
                .insert(talentSpecializations)
                .values({ talentId: talent!.id, name: null })
                .returning();
            spec[name] = specialization!.id;
        }
    });

    const pools = async () => {
        const sheet = await service.findActiveByUserId(s.userId);
        return {
            fortune: [sheet.fortuneCurrent, sheet.fortuneMax],
            resolve: [sheet.resolveCurrent, sheet.resolveMax],
        };
    };

    it('adds 1 to the max and the current value per advance', async () => {
        await service.addTalent(s.userId, spec['Fortunato']!);
        await service.addTalent(s.userId, spec['Risoluto']!);
        await service.updateTalentAdvancement(s.userId, spec['Risoluto']!, 3);

        // fate 2, resilience 1
        expect(await pools()).toEqual({ fortune: [3, 3], resolve: [4, 4] });
    });

    it('caps the current value when removed', async () => {
        await service.addTalent(s.userId, spec['Fortunato']!);

        await service.removeTalent(s.userId, spec['Fortunato']!);

        expect(await pools()).toMatchObject({ fortune: [2, 2] });
    });
});

describe('updateCharacteristic', () => {
    let s: Seed;

    beforeEach(async () => {
        s = await seed();
        await service.createCharacter(s.userId, validInput(s));
    });

    const findAgility = async () =>
        (await service.findActiveByUserId(s.userId)).characteristics.find(
            (c) => c.name === 'Agilità',
        );

    it('updates only the given fields', async () => {
        await service.updateCharacteristic(s.userId, s.charId('Agilità'), {
            advancement: 7,
        });

        expect(await findAgility()).toMatchObject({
            value: 20,
            advancement: 7,
        });

        await service.updateCharacteristic(s.userId, s.charId('Agilità'), {
            value: 33,
        });

        expect(await findAgility()).toMatchObject({
            value: 33,
            advancement: 7,
        });
    });

    it('adds what the max wounds gain to the current wounds', async () => {
        await service.updateStats(s.userId, { healthCurrent: 5 });

        await service.updateCharacteristic(s.userId, s.charId('Resistenza'), {
            advancement: 20,
        });

        // TB 4 -> 6: max 13 -> 17
        const sheet = await service.findActiveByUserId(s.userId);
        expect(sheet).toMatchObject({ healthCurrent: 9, healthMax: 17 });
    });

    it('caps the current wounds when the max wounds drop below them', async () => {
        await service.updateCharacteristic(s.userId, s.charId('Forza'), {
            value: 10,
        });

        // SB 3 -> 1: max 13 -> 11
        const sheet = await service.findActiveByUserId(s.userId);
        expect(sheet).toMatchObject({ healthCurrent: 11, healthMax: 11 });
    });

    it('leaves the wounds alone for a characteristic outside the formula', async () => {
        await service.updateStats(s.userId, { healthCurrent: 5 });

        await service.updateCharacteristic(s.userId, s.charId('Agilità'), {
            advancement: 20,
        });

        const sheet = await service.findActiveByUserId(s.userId);
        expect(sheet).toMatchObject({ healthCurrent: 5, healthMax: 13 });
    });

    it('accepts a current value over 99', async () => {
        await service.updateCharacteristic(s.userId, s.charId('Agilità'), {
            advancement: 80,
        });

        expect(await findAgility()).toMatchObject({
            value: 20,
            advancement: 80,
        });
    });

    it('rejects a characteristic the character does not have', async () => {
        await expect(
            service.updateCharacteristic(s.userId, 999, { value: 30 }),
        ).rejects.toThrow(CharacteristicNotFoundError);
    });
});

describe('updateStats', () => {
    let s: Seed;

    beforeEach(async () => {
        s = await seed();
        await service.createCharacter(s.userId, validInput(s));
    });

    it('updates only the given stats', async () => {
        await service.updateStats(s.userId, {
            healthCurrent: 4,
            resolveCurrent: 0,
            moneyGold: 7,
        });

        const sheet = await service.findActiveByUserId(s.userId);
        expect(sheet).toMatchObject({
            healthCurrent: 4,
            healthMax: 13,
            fate: 2,
            fortuneCurrent: 2,
            fortuneMax: 2,
            resilience: 1,
            resolveCurrent: 0,
            resolveMax: 1,
            moneyGold: 7,
            moneySilver: 0,
        });
    });

    it('sets the Sin Points, with no faith without the talents', async () => {
        await service.updateStats(s.userId, { sin: 3 });

        const sheet = await service.findActiveByUserId(s.userId);
        expect(sheet.sin).toBe(3);
        expect(sheet.faith).toBeNull();
    });

    it('caps the current values set to the max of their pool', async () => {
        await service.updateStats(s.userId, {
            healthCurrent: 20,
            fortuneCurrent: 5,
            resolveCurrent: 5,
        });

        const sheet = await service.findActiveByUserId(s.userId);
        expect(sheet).toMatchObject({
            healthCurrent: 13,
            healthMax: 13,
            fortuneCurrent: 2,
            resolveCurrent: 1,
        });
    });

    it('moves the max fortune with the fate', async () => {
        await service.updateStats(s.userId, { fortuneCurrent: 1 });

        await service.updateStats(s.userId, { fate: 4 });
        // max 2 -> 4: the gain is added
        expect(await service.findActiveByUserId(s.userId)).toMatchObject({
            fortuneCurrent: 3,
            fortuneMax: 4,
        });

        await service.updateStats(s.userId, { fate: 1 });
        // max 4 -> 1: capped
        expect(await service.findActiveByUserId(s.userId)).toMatchObject({
            fortuneCurrent: 1,
            fortuneMax: 1,
        });
    });

    it('moves the max resolve with the resilience', async () => {
        await service.updateStats(s.userId, { resilience: 3 });

        expect(await service.findActiveByUserId(s.userId)).toMatchObject({
            resolveCurrent: 3,
            resolveMax: 3,
        });
    });

    it('does not touch the character of another user', async () => {
        const other = randomUUID();
        await db.insert(users).values({ userId: other });

        await expect(
            service.updateStats(other, { healthCurrent: 1 }),
        ).rejects.toThrow(ActiveCharacterNotFoundError);
        const sheet = await service.findActiveByUserId(s.userId);
        expect(sheet.healthCurrent).toBe(13);
    });
});

describe('setCareer', () => {
    let s: Seed;
    let bravoId: number;

    beforeEach(async () => {
        s = await seed();
        await service.createCharacter(s.userId, validInput(s));
        await db.insert(careerStatus).values({
            careerId: s.careerId,
            level: 2,
            tierId: s.tierId,
            standing: 3,
            name: 'Soldato',
        });
        const [bravo] = await db
            .insert(careers)
            .values({ name: 'Bravaccio', classId: s.classId })
            .returning();
        bravoId = bravo!.id;
        await db.insert(careerStatus).values([
            {
                careerId: bravoId,
                level: 1,
                tierId: s.tierId,
                standing: 1,
                name: 'Teppista',
            },
            {
                careerId: bravoId,
                level: 2,
                tierId: s.tierId,
                standing: 4,
                name: 'Bravaccio',
            },
        ]);
    });

    it('advances in the current career, with its standing', async () => {
        await service.setCareer(s.userId, { careerId: s.careerId, level: 2 });

        const sheet = await service.findActiveByUserId(s.userId);
        expect(sheet.career).toMatchObject({ name: 'Soldato', level: 2 });
        expect(sheet.careerHistory).toEqual([]);
        expect(sheet.standing).toBe(3);
    });

    it('changes career, keeping the old one in the history', async () => {
        await service.setCareer(s.userId, { careerId: bravoId, level: 2 });

        const sheet = await service.findActiveByUserId(s.userId);
        expect(sheet.career).toMatchObject({
            name: 'Bravaccio',
            level: 2,
            levelName: 'Bravaccio',
        });
        expect(sheet.careerHistory).toEqual([
            {
                id: s.careerId,
                name: 'Soldato',
                class: { id: s.classId, name: 'Guerrieri' },
                level: 1,
                levelName: 'Recluta',
            },
        ]);
        expect(sheet.standing).toBe(4);
    });

    it('resumes a career taken before, at the chosen level', async () => {
        await service.setCareer(s.userId, { careerId: bravoId, level: 1 });
        await service.setCareer(s.userId, { careerId: s.careerId, level: 2 });

        const sheet = await service.findActiveByUserId(s.userId);
        expect(sheet.career).toMatchObject({ name: 'Soldato', level: 2 });
        expect(sheet.careerHistory.map((c) => c.name)).toEqual(['Bravaccio']);
        expect(sheet.standing).toBe(3);
    });

    it('throws for a level the career does not have', async () => {
        await expect(
            service.setCareer(s.userId, { careerId: bravoId, level: 3 }),
        ).rejects.toThrow(CareerLevelNotFoundError);
    });

    it('removes a previous career from the history', async () => {
        await service.setCareer(s.userId, { careerId: bravoId, level: 1 });
        await service.setCareer(s.userId, { careerId: s.careerId, level: 1 });

        await service.removeCareer(s.userId, bravoId);

        const sheet = await service.findActiveByUserId(s.userId);
        expect(sheet.career).toMatchObject({ name: 'Soldato', level: 1 });
        expect(sheet.careerHistory).toEqual([]);
        expect(sheet.standing).toBe(2);
    });

    it('undoes a change of career by removing the current one', async () => {
        await service.setCareer(s.userId, { careerId: s.careerId, level: 2 });
        await service.setCareer(s.userId, { careerId: bravoId, level: 2 });

        await service.removeCareer(s.userId, bravoId);

        const sheet = await service.findActiveByUserId(s.userId);
        expect(sheet.career).toMatchObject({ name: 'Soldato', level: 2 });
        expect(sheet.careerHistory).toEqual([]);
        // the standing of Soldato level 2, not of Bravaccio level 2
        expect(sheet.standing).toBe(3);
    });

    it('does not remove the only career', async () => {
        await expect(
            service.removeCareer(s.userId, s.careerId),
        ).rejects.toThrow(OnlyCareerNotRemovableError);
        const sheet = await service.findActiveByUserId(s.userId);
        expect(sheet.career).toMatchObject({ name: 'Soldato' });
    });
});

describe('deleteCharacter', () => {
    let s: Seed;

    beforeEach(async () => {
        s = await seed();
        await service.createCharacter(s.userId, validInput(s));
    });

    it('deactivates the character, keeping it in the DB', async () => {
        await service.deleteCharacter(s.userId);

        await expect(service.findActiveByUserId(s.userId)).rejects.toThrow(
            ActiveCharacterNotFoundError,
        );
        const rows = await db.select().from(characters);
        expect(rows).toEqual([
            expect.objectContaining({ name: 'Hans', active: false }),
        ]);
    });

    it('lets the user create a new character', async () => {
        await service.deleteCharacter(s.userId);

        await service.createCharacter(s.userId, {
            ...validInput(s),
            name: 'Franz',
        });

        const sheet = await service.findActiveByUserId(s.userId);
        expect(sheet.name).toBe('Franz');
    });

    it('throws when there is no active character', async () => {
        await service.deleteCharacter(s.userId);

        await expect(service.deleteCharacter(s.userId)).rejects.toThrow(
            ActiveCharacterNotFoundError,
        );
    });
});

describe('weapons on the sheet', () => {
    it('lists the weapons with their qualities', async () => {
        const s = await seed();
        await service.createCharacter(s.userId, validInput(s));
        const sheetBefore = await service.findActiveByUserId(s.userId);
        expect(sheetBefore.weapons).toEqual([]);
        expect(sheetBefore.armour).toEqual([]);

        const [shieldQuality] = await db
            .insert(itemQualities)
            .values({
                name: 'Scudo',
                kind: 'quality',
                graded: true,
                appliesTo: 'weapon',
                description: 'PA in parata',
            })
            .returning();
        const [weapon] = await db
            .insert(characterWeapons)
            .values({
                characterId: sheetBefore.id,
                name: 'Scudo',
                group: 'Armi Base',
                kind: 'melee',
                reach: 'Molto Corta',
                damage: 2,
                damageAddsSb: true,
            })
            .returning();
        await db.insert(characterWeaponQualities).values({
            characterWeaponId: weapon!.id,
            qualityId: shieldQuality!.id,
            grade: 2,
        });

        const { weapons } = await service.findActiveByUserId(s.userId);
        expect(weapons).toEqual([
            {
                id: weapon!.id,
                weaponId: null,
                name: 'Scudo',
                group: 'Armi Base',
                kind: 'melee',
                twoHanded: false,
                reach: 'Molto Corta',
                range: null,
                damage: 2,
                damageAddsSb: true,
                priceGold: null,
                priceSilver: null,
                priceCopper: null,
                notes: null,
                wielded: false,
                qualities: [
                    {
                        id: shieldQuality!.id,
                        name: 'Scudo',
                        kind: 'quality',
                        graded: true,
                        grade: 2,
                        description: 'PA in parata',
                    },
                ],
            },
        ]);
    });
});

describe('items', () => {
    let s: Seed;

    beforeEach(async () => {
        s = await seed();
        await service.createCharacter(s.userId, validInput(s));
    });

    it('starts with no items', async () => {
        const sheet = await service.findActiveByUserId(s.userId);

        expect(sheet.items).toEqual([]);
    });

    it('adds items, listed in insertion order', async () => {
        const { id: rope } = await service.addItem(s.userId, {
            name: 'Corda',
            quantity: 2,
            priceSilver: 10,
        });
        const { id: backpack } = await service.addItem(s.userId, {
            name: 'Zaino',
            priceGold: 0,
            priceSilver: 4,
            priceCopper: 10,
        });

        const { items } = await service.findActiveByUserId(s.userId);
        expect(items).toEqual([
            {
                id: rope,
                name: 'Corda',
                quantity: 2,
                priceGold: null,
                priceSilver: 10,
                priceCopper: null,
            },
            {
                id: backpack,
                name: 'Zaino',
                quantity: 1,
                priceGold: 0,
                priceSilver: 4,
                priceCopper: 10,
            },
        ]);
    });

    it('updates an item and clears a price part with null', async () => {
        const { id } = await service.addItem(s.userId, {
            name: 'Corda',
            priceSilver: 10,
            priceCopper: 6,
        });

        await service.updateItem(s.userId, id, {
            name: 'Corda (10 m)',
            quantity: 3,
            priceCopper: null,
        });

        const { items } = await service.findActiveByUserId(s.userId);
        expect(items).toEqual([
            {
                id,
                name: 'Corda (10 m)',
                quantity: 3,
                priceGold: null,
                priceSilver: 10,
                priceCopper: null,
            },
        ]);
    });

    it('rejects a duplicate name, ignoring case', async () => {
        await service.addItem(s.userId, { name: 'Corda' });

        await expect(
            service.addItem(s.userId, { name: 'CORDA' }),
        ).rejects.toThrow(ItemNameTakenError);
    });

    it('removes an item', async () => {
        const { id } = await service.addItem(s.userId, { name: 'Corda' });

        await service.removeItem(s.userId, id);

        const { items } = await service.findActiveByUserId(s.userId);
        expect(items).toEqual([]);
    });

    it('does not touch the items of another user', async () => {
        const { id } = await service.addItem(s.userId, { name: 'Corda' });
        const other = randomUUID();
        await db.insert(users).values({ userId: other });
        await service.createCharacter(other, {
            ...validInput(s),
            name: 'Franz',
        });

        await expect(service.removeItem(other, id)).rejects.toThrow(
            ItemNotFoundError,
        );
        await expect(
            service.updateItem(other, id, { quantity: 9 }),
        ).rejects.toThrow(ItemNotFoundError);
        const { items } = await service.findActiveByUserId(s.userId);
        expect(items).toHaveLength(1);
        expect(items[0]?.quantity).toBe(1);
    });
});

describe('initiative', () => {
    let s: Seed;

    /** Creates a character for a new user and sets its Initiative and Agility. */
    async function character(
        name: string,
        initiative: number,
        agility: number,
    ) {
        const userId = randomUUID();
        await db.insert(users).values({ userId });
        await service.createCharacter(userId, { ...validInput(s), name });
        const created = await findCharacter(userId);
        for (const [characteristic, value] of [
            ['Iniziativa', initiative],
            ['Agilità', agility],
        ] as const) {
            await db
                .update(characterCharacteristics)
                .set({ value, advancement: 0 })
                .where(
                    and(
                        eq(characterCharacteristics.characterId, created!.id),
                        eq(
                            characterCharacteristics.characteristicId,
                            s.charId(characteristic),
                        ),
                    ),
                );
        }
        return created!.id;
    }

    const names = async () =>
        (await initiativeService.retrieve()).map((i) => i.combatant);

    beforeEach(async () => {
        s = await seed();
        draws = [];
    });

    it('orders the active characters by Initiative, then Agility', async () => {
        await character('Perdita', 33, 40);
        await character('Tollich', 38, 30);
        const salundra = await character('Salundra', 33, 45);
        await db
            .update(characterCharacteristics)
            .set({ advancement: 2 })
            .where(
                and(
                    eq(characterCharacteristics.characterId, salundra),
                    eq(
                        characterCharacteristics.characteristicId,
                        s.charId('Iniziativa'),
                    ),
                ),
            );

        const result = await initiativeService.calculate();

        expect(result).toEqual([
            {
                id: expect.any(Number),
                combatant: 'Tollich',
                value: 38,
                order: 0,
            },
            // 33 + 2 advances
            {
                id: expect.any(Number),
                combatant: 'Salundra',
                value: 35,
                order: 1,
            },
            {
                id: expect.any(Number),
                combatant: 'Perdita',
                value: 33,
                order: 2,
            },
        ]);
    });

    it('rejects a character without Agility', async () => {
        const id = await character('Perdita', 33, 40);
        await db
            .delete(characterCharacteristics)
            .where(
                and(
                    eq(characterCharacteristics.characterId, id),
                    eq(
                        characterCharacteristics.characteristicId,
                        s.charId('Agilità'),
                    ),
                ),
            );

        await expect(initiativeService.calculate()).rejects.toThrow(
            InitiativeCharacteristicMissingError,
        );
    });

    it('adds numbered NPCs into the order, settling their tie', async () => {
        await character('Tollich', 38, 30);
        await character('Perdita', 33, 40);
        await initiativeService.calculate();
        // Agility tests: Cultista 1 rolls 72 (-4 SL), Cultista 2 rolls 15 (+2 SL)
        draws = [0.71, 0.21, 0.11, 0.51];

        const result = await initiativeService.add({
            name: 'Cultista',
            initiative: 35,
            agility: 30,
            quantity: 2,
        });

        expect(result.map((i) => [i.combatant, i.order])).toEqual([
            ['Tollich', 0],
            ['Cultista 2', 1],
            ['Cultista 1', 2],
            ['Perdita', 3],
        ]);
        expect(draws).toEqual([]);
    });

    it('re-sorts on a new value and moves on a new position', async () => {
        await character('Tollich', 38, 30);
        await character('Perdita', 33, 40);
        const [tollich] = await initiativeService.calculate();

        await initiativeService.update(tollich!.id, { value: 20 });
        expect(await names()).toEqual(['Perdita', 'Tollich']);

        await initiativeService.update(tollich!.id, { order: 0, name: 'Tol' });
        expect(await names()).toEqual(['Tol', 'Perdita']);
    });

    it('empties the order', async () => {
        await character('Tollich', 38, 30);
        await initiativeService.calculate();

        await initiativeService.delete();

        expect(await initiativeService.retrieve()).toEqual([]);
    });
});
