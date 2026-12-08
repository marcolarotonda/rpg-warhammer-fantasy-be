import type { Db } from '@/db/db.js';
import {
    abilities,
    abilitySpecializations,
    characteristics,
    raceAbilities,
    raceCharacteristics,
    raceRandomTalents,
    raceTalentGroupOptions,
    raceTalentGroups,
    raceTalents,
    races,
    talentSpecializations,
    talents,
} from '@/db/index.js';
import { createCareersRepo } from '@/repository/careers.repo.js';
import { createRaceRepo } from '@/repository/race.repo.js';
import {
    type CharacterCreationService,
    createCharacterCreationService,
} from '@/service/character-creation.service.js';
import { StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import type { Pool } from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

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
    await seed(db);
    service = createCharacterCreationService(
        createRaceRepo(db),
        createCareersRepo(db),
    );
}, 60_000);

afterAll(async () => {
    await closePool(pool);
    await stopContainer(container);
});

async function seed(db: Db) {
    // inserted out of order on purpose: output must follow `order`
    const [ag, ws] = (await db
        .insert(characteristics)
        .values([
            { name: 'Agilità', order: 6 },
            { name: 'Abilità di Combattimento', order: 1 },
        ])
        .returning()) as [
        typeof characteristics.$inferSelect,
        typeof characteristics.$inferSelect,
    ];

    const [nascondersi] = await db
        .insert(abilities)
        .values({
            name: 'Nascondersi',
            basic: true,
            group: true,
            characteristicId: ag.id,
        })
        .returning();
    const [nascondersiAny] = await db
        .insert(abilitySpecializations)
        .values({ abilityId: nascondersi!.id, name: null })
        .returning();

    const [piccolo, cortese, buonSenso] = await db
        .insert(talents)
        .values(
            ['Piccolo', 'Cortese', 'Buon Senso'].map((name) => ({
                name,
                description: `${name} description`,
                group: false,
                maxType: 'fixed',
                maxValue: 1,
            })),
        )
        .returning();
    const [piccoloSpec, corteseSpec, buonSensoSpec] = await db
        .insert(talentSpecializations)
        .values([
            { talentId: piccolo!.id },
            { talentId: cortese!.id },
            { talentId: buonSenso!.id },
        ])
        .returning();

    const [halfling, nano] = await db
        .insert(races)
        .values([
            {
                name: 'Halfling',
                fate: 0,
                resilience: 2,
                extraPoints: 3,
                movement: 3,
                woundsUseStrength: false,
            },
            {
                name: 'Nano',
                fate: 0,
                resilience: 2,
                extraPoints: 2,
                movement: 3,
                woundsUseStrength: true,
            },
        ])
        .returning();

    await db.insert(raceCharacteristics).values([
        { raceId: halfling!.id, characteristicId: ag.id, modifier: 20 },
        { raceId: halfling!.id, characteristicId: ws.id, modifier: 10 },
    ]);
    await db.insert(raceAbilities).values({
        raceId: halfling!.id,
        specializationId: nascondersiAny!.id,
    });
    await db.insert(raceTalents).values({
        raceId: halfling!.id,
        specializationId: piccoloSpec!.id,
    });
    const [group] = await db
        .insert(raceTalentGroups)
        .values({ raceId: nano!.id })
        .returning();
    await db.insert(raceTalentGroupOptions).values([
        { raceTalentGroupId: group!.id, specializationId: corteseSpec!.id },
        { raceTalentGroupId: group!.id, specializationId: buonSensoSpec!.id },
    ]);
    await db
        .insert(raceRandomTalents)
        .values({ raceId: halfling!.id, count: 2 });
}

describe('getRaces', () => {
    it('should load races with all creation details', async () => {
        const result = await service.getRaces();

        expect(result.map((r) => r.name)).toEqual(['Halfling', 'Nano']);

        const [halfling, nano] = result;
        expect(halfling?.characteristics.map((c) => c.name)).toEqual([
            'Abilità di Combattimento',
            'Agilità',
        ]);
        expect(halfling?.abilities).toEqual([
            expect.objectContaining({
                name: 'Nascondersi',
                specialization: null,
                anySpecialization: true,
                characteristic: expect.objectContaining({ name: 'Agilità' }),
            }),
        ]);
        expect(halfling?.talents).toEqual([
            expect.objectContaining({
                name: 'Piccolo',
                description: 'Piccolo description',
            }),
        ]);
        expect(halfling?.randomTalents).toBe(2);

        expect(nano?.talentChoices).toHaveLength(1);
        expect(nano?.talentChoices[0]?.options.map((o) => o.name)).toEqual([
            'Buon Senso',
            'Cortese',
        ]);
        expect(nano?.randomTalents).toBe(0);
        expect(nano?.characteristics).toEqual([]);
    });
});
