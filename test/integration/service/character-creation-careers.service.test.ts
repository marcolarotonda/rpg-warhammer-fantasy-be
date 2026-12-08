import type { Db } from '@/db/db.js';
import {
    abilities,
    abilitySpecializations,
    careerAbilities,
    careerCharacteristics,
    careerStatus,
    careerTalents,
    careers,
    characteristics,
    classes,
    talentSpecializations,
    talents,
    tiers,
} from '@/db/index.js';
import { CareerNotFoundError } from '@/errors/careers.errors.js';
import { createCareersRepo } from '@/repository/careers.repo.js';
import { createRaceRepo } from '@/repository/race.repo.js';
import {
    type CharacterCreationService,
    createCharacterCreationService,
} from '@/service/character-creation.service.js';
import type { StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import { sql } from 'drizzle-orm';
import type { Pool } from 'pg';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';

import {
    closePool,
    createPgContainer,
    migrateTestSchema,
    stopContainer,
} from '../utils/container.db.js';

let container: StartedPostgreSqlContainer;
let db: Db;
let pool: Pool;
let service: CharacterCreationService;

beforeAll(async () => {
    const pg = await createPgContainer();
    container = pg.container;
    db = pg.db;
    pool = pg.pool;

    await migrateTestSchema(db);

    service = createCharacterCreationService(
        createRaceRepo(db),
        createCareersRepo(db),
    );
}, 60_000);

afterAll(async () => {
    await closePool(pool);
    await stopContainer(container);
});

afterEach(async () => {
    await db.execute(sql`
        TRUNCATE TABLE
            career_talents, talent_specializations, talents,
            career_abilities, ability_specializations, abilities,
            career_characteristics, career_status, careers, classes,
            characteristics, tiers
        RESTART IDENTITY CASCADE
    `);
});

async function seedClasses() {
    const [warriors, academics] = await db
        .insert(classes)
        .values([{ name: 'Guerrieri' }, { name: 'Accademici' }])
        .returning();
    await db.insert(careers).values([
        { name: 'Soldato', classId: warriors!.id },
        { name: 'Bravaccio', classId: warriors!.id },
        { name: 'Medico', classId: academics!.id },
    ]);
}

async function seedSoldier(): Promise<number> {
    const [silver, gold] = await db
        .insert(tiers)
        .values([
            { name: 'Argento', order: 1 },
            { name: 'Oro', order: 2 },
        ])
        .returning();
    const [ws, bs, t] = await db
        .insert(characteristics)
        .values([
            { name: 'Abilità di Combattimento', order: 1 },
            { name: 'Abilità Balistica', order: 2 },
            { name: 'Resistenza', order: 4 },
        ])
        .returning();
    const [warriors] = await db
        .insert(classes)
        .values({ name: 'Guerrieri' })
        .returning();
    const [soldier] = await db
        .insert(careers)
        .values({ name: 'Soldato', classId: warriors!.id })
        .returning();
    const careerId = soldier!.id;

    await db.insert(careerStatus).values([
        {
            careerId,
            level: 2,
            tierId: silver!.id,
            standing: 3,
            name: 'Soldato',
        },
        {
            careerId,
            level: 1,
            tierId: silver!.id,
            standing: 1,
            name: 'Recluta',
        },
        {
            careerId,
            level: 4,
            tierId: gold!.id,
            standing: 1,
            name: 'Ufficiale',
        },
        {
            careerId,
            level: 3,
            tierId: silver!.id,
            standing: 5,
            name: 'Sergente',
        },
    ]);
    await db.insert(careerCharacteristics).values([
        { careerId, characteristicId: t!.id, level: 1 },
        { careerId, characteristicId: ws!.id, level: 1 },
        { careerId, characteristicId: bs!.id, level: 2 },
    ]);

    const [play, melee, dodge] = await db
        .insert(abilities)
        .values([
            {
                name: 'Suonare',
                basic: false,
                group: true,
                characteristicId: ws!.id,
            },
            {
                name: 'Mischia',
                basic: true,
                group: true,
                characteristicId: ws!.id,
            },
            {
                name: 'Schivare',
                basic: true,
                group: false,
                characteristicId: ws!.id,
            },
        ])
        .returning();
    const [drum, fife, anyMelee, dodgeSpec] = await db
        .insert(abilitySpecializations)
        .values([
            { abilityId: play!.id, name: 'Tamburo' },
            { abilityId: play!.id, name: 'Fiffaro' },
            { abilityId: melee!.id, name: null },
            { abilityId: dodge!.id, name: null },
        ])
        .returning();
    await db.insert(careerAbilities).values([
        { careerId, specializationId: drum!.id, level: 1, choiceGroup: 1 },
        { careerId, specializationId: fife!.id, level: 1, choiceGroup: 1 },
        { careerId, specializationId: dodgeSpec!.id, level: 1 },
        { careerId, specializationId: anyMelee!.id, level: 2 },
    ]);

    const [etiquette, warrior] = await db
        .insert(talents)
        .values([
            {
                name: 'Etichetta (Gruppo)',
                description: '-',
                group: true,
                maxType: 'unlimited',
            },
            {
                name: 'Guerriero Nato',
                description: '-',
                group: false,
                maxType: 'fixed',
                maxValue: 1,
            },
        ])
        .returning();
    const [soldiers, warriorSpec] = await db
        .insert(talentSpecializations)
        .values([
            { talentId: etiquette!.id, name: 'Soldati' },
            { talentId: warrior!.id, name: null },
        ])
        .returning();
    await db.insert(careerTalents).values([
        { careerId, specializationId: warriorSpec!.id, level: 1 },
        { careerId, specializationId: soldiers!.id, level: 2 },
    ]);

    return careerId;
}

describe('getClasses', () => {
    it('returns an empty list when there are no classes', async () => {
        expect(await service.getClasses()).toEqual([]);
    });
    it('returns classes with their careers, sorted by name', async () => {
        await seedClasses();
        expect(await service.getClasses()).toEqual([
            { id: 2, name: 'Accademici', careers: [{ id: 3, name: 'Medico' }] },
            {
                id: 1,
                name: 'Guerrieri',
                careers: [
                    { id: 2, name: 'Bravaccio' },
                    { id: 1, name: 'Soldato' },
                ],
            },
        ]);
    });
});

describe('getCareer', () => {
    it('throws CareerNotFoundError', async () => {
        await expect(service.getCareer(999)).rejects.toThrow(
            CareerNotFoundError,
        );
    });
    it('returns the career with its levels', async () => {
        const careerId = await seedSoldier();
        const career = await service.getCareer(careerId);

        expect(career.name).toBe('Soldato');
        expect(career.class).toEqual({ id: 1, name: 'Guerrieri' });
        expect(career.levels.map((l) => [l.level, l.name])).toEqual([
            [1, 'Recluta'],
            [2, 'Soldato'],
            [3, 'Sergente'],
            [4, 'Ufficiale'],
        ]);
        expect(career.levels[3]?.status).toEqual({ tier: 'Oro', standing: 1 });

        const [level1, level2, level3] = career.levels;
        const ws = { id: 1, name: 'Abilità di Combattimento' };
        expect(level1?.characteristics.map((c) => c.name)).toEqual([
            'Abilità di Combattimento',
            'Resistenza',
        ]);
        expect(level1?.abilities).toEqual([
            {
                id: 4,
                abilityId: 3,
                name: 'Schivare',
                specialization: null,
                anySpecialization: false,
                basic: true,
                characteristic: ws,
            },
        ]);
        expect(level1?.abilityChoices).toEqual([
            {
                id: 1,
                options: [
                    {
                        id: 2,
                        abilityId: 1,
                        name: 'Suonare',
                        specialization: 'Fiffaro',
                        anySpecialization: false,
                        basic: false,
                        characteristic: ws,
                    },
                    {
                        id: 1,
                        abilityId: 1,
                        name: 'Suonare',
                        specialization: 'Tamburo',
                        anySpecialization: false,
                        basic: false,
                        characteristic: ws,
                    },
                ],
            },
        ]);
        expect(level1?.talents).toEqual([
            {
                id: 2,
                talentId: 2,
                name: 'Guerriero Nato',
                specialization: null,
                anySpecialization: false,
                description: '-',
            },
        ]);
        expect(level1?.talentChoices).toEqual([]);

        expect(level2?.characteristics).toEqual([
            { id: 2, name: 'Abilità Balistica' },
        ]);
        expect(level2?.abilities).toEqual([
            {
                id: 3,
                abilityId: 2,
                name: 'Mischia',
                specialization: null,
                anySpecialization: true,
                basic: true,
                characteristic: ws,
            },
        ]);
        expect(level2?.abilityChoices).toEqual([]);
        expect(level2?.talents).toEqual([
            {
                id: 1,
                talentId: 1,
                name: 'Etichetta (Gruppo)',
                specialization: 'Soldati',
                anySpecialization: false,
                description: '-',
            },
        ]);

        expect(level3).toMatchObject({
            characteristics: [],
            abilities: [],
            abilityChoices: [],
            talents: [],
            talentChoices: [],
        });
    });
});
