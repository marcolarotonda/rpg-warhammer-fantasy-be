import type { Db } from '@/db/db.js';
import {
    abilities,
    abilitySpecializations,
    characterCharacteristics,
    characterSpells,
    characterTalents,
    characteristics,
    characters,
    lores,
    races,
    spells,
    talentSpecializations,
    talents,
    tiers,
    users,
} from '@/db/index.js';
import {
    SpellAlreadyKnownError,
    SpellNotAccessibleError,
} from '@/errors/magic.errors.js';
import { createCharacterSpellsRepo } from '@/repository/character-spells.repo.js';
import { createCharactersRepo } from '@/repository/characters.repo.js';
import { createMagicRepo } from '@/repository/magic.repo.js';
import { createUsersRepo } from '@/repository/users.repo.js';
import {
    type MagicService,
    createMagicService,
} from '@/service/magic.service.js';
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
let service: MagicService;

beforeAll(async () => {
    const pg = await createPgContainer();
    container = pg.container;
    db = pg.db;
    pool = pg.pool;
    await migrateTestSchema(db);

    service = createMagicService(
        createUsersRepo(db),
        createCharactersRepo(db),
        createMagicRepo(db),
        createCharacterSpellsRepo(db),
    );
}, 60_000);

afterAll(async () => {
    await closePool(pool);
    await stopContainer(container);
});

afterEach(async () => {
    await db.execute(sql`
        TRUNCATE TABLE
            character_spells, spells, lores,
            character_talent, talent_specializations, talents,
            character_characteristics, ability_specializations, abilities,
            characteristics, characters, races, tiers, users
        RESTART IDENTITY CASCADE
    `);
});

type Seed = Awaited<ReturnType<typeof seed>>;

/**
 * Magia Minore, Magia Arcana (Bestie) and (Fuoco); Incanalare (Ghur) and
 * (Aqshy); two petty spells, an arcane one and one for each lore. A user
 * with an active character with Volontà 30 and Intelligenza 20, no talent yet.
 */
async function seed() {
    const [willpower, intelligence] = await db
        .insert(characteristics)
        .values([
            { name: 'Volontà', order: 0 },
            { name: 'Intelligenza', order: 1 },
        ])
        .returning();

    const [petty, arcane] = await db
        .insert(talents)
        .values(
            ['Magia Minore', 'Magia Arcana (Sapere)'].map((name) => ({
                name,
                description: `${name} description`,
                group: name !== 'Magia Minore',
                maxType: 'fixed',
                maxValue: 1,
            })),
        )
        .returning();
    const [pettySpec, beastsSpec, fireSpec] = await db
        .insert(talentSpecializations)
        .values([
            { talentId: petty!.id, name: null },
            { talentId: arcane!.id, name: 'Bestie' },
            { talentId: arcane!.id, name: 'Fuoco' },
        ])
        .returning();

    const [channelling] = await db
        .insert(abilities)
        .values({
            name: 'Incanalare',
            basic: false,
            group: true,
            characteristicId: willpower!.id,
        })
        .returning();
    const [ghur, aqshy] = await db
        .insert(abilitySpecializations)
        .values([
            { abilityId: channelling!.id, name: 'Ghur' },
            { abilityId: channelling!.id, name: 'Aqshy' },
        ])
        .returning();

    const [beasts, fire] = await db
        .insert(lores)
        .values([
            {
                name: 'Sapere delle Bestie',
                specializationId: beastsSpec!.id,
                windSpecializationId: ghur!.id,
                description: 'Spaventoso',
                ingredients: 'Pelli',
            },
            {
                name: 'Sapere del Fuoco',
                specializationId: fireSpec!.id,
                windSpecializationId: aqshy!.id,
                description: 'In Fiamme',
                ingredients: null,
            },
        ])
        .returning();
    const spell = (
        name: string,
        kind: 'minor' | 'arcane' | 'lore',
        loreId: number | null = null,
    ) => ({
        name,
        kind,
        loreId,
        cn: kind === 'minor' ? 0 : 6,
        range: 'Tocco',
        targets: '1',
        duration: 'Istantanea',
        description: `${name} description`,
    });
    const [sleep, light, bolt, spear, wall] = await db
        .insert(spells)
        .values([
            spell('Sonno', 'minor'),
            spell('Luce', 'minor'),
            spell('Strale', 'arcane'),
            spell('Lancia d’Ambra', 'lore', beasts!.id),
            spell('Muro di Fuoco', 'lore', fire!.id),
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
            name: 'Ulrike',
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
    await db.insert(characterCharacteristics).values([
        {
            characterId: character!.id,
            characteristicId: willpower!.id,
            value: 30,
        },
        {
            characterId: character!.id,
            characteristicId: intelligence!.id,
            value: 20,
        },
    ]);

    return {
        userId,
        characterId: character!.id,
        spec: {
            petty: pettySpec!.id,
            beasts: beastsSpec!.id,
            fire: fireSpec!.id,
        },
        ghur: ghur!.id,
        spell: {
            sleep: sleep!.id,
            light: light!.id,
            bolt: bolt!.id,
            spear: spear!.id,
            wall: wall!.id,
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

async function magic() {
    const owned = await db.query.characterTalents.findMany({
        where: eq(characterTalents.characterId, s.characterId),
    });
    return await service.findForCharacter(
        s.characterId,
        owned.map((t) => t.specializationId),
    );
}

const names = (list: { name: string }[] | null | undefined) =>
    list?.map((x) => x.name);

describe('magic', () => {
    it('is null without the talents', async () => {
        expect(await magic()).toBeNull();
    });

    it('gives the lore with its Wind, and the spells memorized', async () => {
        await giveTalent(s.spec.petty);
        await giveTalent(s.spec.beasts);
        await service.addSpell(s.userId, s.spell.sleep);
        await service.addSpell(s.userId, s.spell.bolt);
        await service.addSpell(s.userId, s.spell.spear);

        const result = await magic();

        expect(names(result?.minor)).toEqual(['Sonno']);
        expect(names(result?.arcane)).toEqual(['Strale']);
        expect(result?.lores).toEqual([
            expect.objectContaining({
                name: 'Sapere delle Bestie',
                wind: { specializationId: s.ghur, name: 'Ghur' },
            }),
        ]);
        expect(names(result?.lores[0]?.spells)).toEqual(['Lancia d’Ambra']);
    });

    it('lists the spells to learn with their cost, from the bonuses', async () => {
        await giveTalent(s.spec.petty);
        await giveTalent(s.spec.beasts);
        // WPB 3: three petty spells free; IntB 2: two lore spells at 100 XP
        await service.addSpell(s.userId, s.spell.bolt);

        const available = await service.findAvailableSpells(s.userId);

        expect(available.map((x) => [x.name, x.lore, x.cost])).toEqual([
            ['Lancia d’Ambra', 'Sapere delle Bestie', 100],
            ['Luce', null, 0],
            ['Sonno', null, 0],
        ]);
    });

    it('rejects spells of another lore and spells already memorized', async () => {
        await giveTalent(s.spec.beasts);

        await expect(service.addSpell(s.userId, s.spell.wall)).rejects.toThrow(
            SpellNotAccessibleError,
        );
        await expect(service.addSpell(s.userId, s.spell.sleep)).rejects.toThrow(
            SpellNotAccessibleError,
        );
        await service.addSpell(s.userId, s.spell.spear);
        await expect(service.addSpell(s.userId, s.spell.spear)).rejects.toThrow(
            SpellAlreadyKnownError,
        );
    });

    it('hides the spells while the talent is lost, and shows them again', async () => {
        await giveTalent(s.spec.beasts);
        await service.addSpell(s.userId, s.spell.spear);

        await takeTalent(s.spec.beasts);
        expect(await magic()).toBeNull();
        const stored = await db.query.characterSpells.findMany({
            where: eq(characterSpells.characterId, s.characterId),
        });
        expect(stored).toHaveLength(1);

        await giveTalent(s.spec.beasts);
        expect(names((await magic())?.lores[0]?.spells)).toEqual([
            'Lancia d’Ambra',
        ]);
    });

    it('removes a spell memorized', async () => {
        await giveTalent(s.spec.beasts);
        await service.addSpell(s.userId, s.spell.spear);

        await service.removeSpell(s.userId, s.spell.spear);

        expect((await magic())?.lores[0]?.spells).toEqual([]);
    });
});
