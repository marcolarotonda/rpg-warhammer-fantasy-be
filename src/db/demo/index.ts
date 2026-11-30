// Invented demo data for a local, empty database: a small but complete catalogue (races,
// careers, abilities, talents, equipment, cults, lores) plus a demo master and a demo player
// with a ready-made character. Every name and text is made up for the demo; only the names
// the code looks up (characteristics, the talents of pools/initiative/magic/faith, the
// Scudo quality, Linguaggio (Magico)...) are kept as the code expects them.
//
// This file inserts the data defined in the other files of this folder.
import type { Db } from '@/db/db.js';
import {
    abilities,
    abilitySpecializations,
    armour,
    armourQualities,
    blessings,
    careerAbilities,
    careerCharacteristics,
    careerStatus,
    careerTalents,
    careers,
    characterAbilities,
    characterArmour,
    characterArmourQualities,
    characterCareers,
    characterCharacteristics,
    characterItems,
    characterMiracles,
    characterTalents,
    characterWeaponQualities,
    characterWeapons,
    characteristics,
    characters,
    classes,
    cultBlessings,
    cults,
    itemQualities,
    lores,
    miracles,
    raceAbilities,
    raceCharacteristics,
    raceRandomTalents,
    raceTalentGroupOptions,
    raceTalentGroups,
    raceTalents,
    races,
    roles,
    spells,
    talentSpecializations,
    talents,
    tiers,
    userRoles,
    users,
    weaponQualities,
    weapons,
} from '@/db/index.js';
import { computePoolMaxes } from '@/service/pools.js';

import {
    ABILITIES,
    CHARACTERISTICS,
    TALENTS,
    TIERS,
} from './abilities-and-talents.js';
import { CAREERS, CLASSES, RACES } from './careers-and-races.js';
import {
    DEMO_CHARACTER,
    DEMO_MASTER_USER_ID,
    DEMO_PLAYER_USER_ID,
} from './character.js';
import { ARMOUR, ITEM_QUALITIES, WEAPONS } from './equipment.js';
import type { Price } from './equipment.js';
import {
    ARCANE_SPELLS,
    BLESSINGS,
    CULTS,
    LORES,
    MINOR_SPELLS,
} from './faith-and-magic.js';
import type { SpellDef } from './faith-and-magic.js';

type Tx = Parameters<Parameters<Db['transaction']>[0]>[0];

function one<T>(rows: T[]): T {
    const [row] = rows;
    if (row === undefined) {
        throw new Error('insert returned no row');
    }
    return row;
}

function lookup<T>(map: Map<string, T>, key: string): T {
    const value = map.get(key);
    if (value === undefined) {
        throw new Error(`demo data: "${key}" not found`);
    }
    return value;
}

/**
 * "Nome" is the generic row (specialization null), "Nome|Spec" a specialization:
 * the key of the ability and talent specializations below.
 */
const specKey = (name: string, specialization: string | null) =>
    specialization === null ? name : `${name}|${specialization}`;

const priceColumns = (price: Price) => ({
    priceGold: price.gold ?? null,
    priceSilver: price.silver ?? null,
    priceCopper: price.copper ?? null,
});

/** Fills an empty database with the demo catalogue, users and character. */
export async function seedDemoData(db: Db): Promise<void> {
    await db.transaction(async (tx) => {
        const catalogue = await seedCatalogue(tx);
        await seedUsersAndCharacter(tx, catalogue);
    });
}

type Catalogue = Awaited<ReturnType<typeof seedCatalogue>>;

async function seedCatalogue(tx: Tx) {
    const characteristicIds = new Map<string, number>();
    for (const [order, name] of CHARACTERISTICS.entries()) {
        const row = one(
            await tx
                .insert(characteristics)
                .values({ name, order })
                .returning(),
        );
        characteristicIds.set(name, row.id);
    }
    const characteristicId = (name: string) => lookup(characteristicIds, name);

    const tierIds = new Map<string, number>();
    for (const [order, name] of TIERS.entries()) {
        const row = one(
            await tx.insert(tiers).values({ name, order }).returning(),
        );
        tierIds.set(name, row.id);
    }

    // abilities: every one has its generic row (name null), grouped ones also
    // their specializations
    const abilitySpecIds = new Map<string, number>();
    for (const def of ABILITIES) {
        const ability = one(
            await tx
                .insert(abilities)
                .values({
                    name: def.name,
                    basic: def.basic,
                    group: def.specializations !== undefined,
                    characteristicId: characteristicId(def.characteristic),
                })
                .returning(),
        );
        const names = [null, ...(def.specializations ?? [])];
        const rows = await tx
            .insert(abilitySpecializations)
            .values(names.map((name) => ({ abilityId: ability.id, name })))
            .returning();
        for (const row of rows) {
            abilitySpecIds.set(specKey(def.name, row.name), row.id);
        }
    }
    const abilitySpecId = (key: string) => lookup(abilitySpecIds, key);

    const talentSpecIds = new Map<string, number>();
    for (const def of TALENTS) {
        const talent = one(
            await tx
                .insert(talents)
                .values({
                    name: def.name,
                    description: def.description,
                    group: def.specializations !== undefined,
                    maxType: def.maxType,
                    maxValue: def.maxValue ?? null,
                    maxCharacteristicId:
                        def.maxCharacteristic === undefined
                            ? null
                            : characteristicId(def.maxCharacteristic),
                    tests: def.tests ?? null,
                })
                .returning(),
        );
        const names = [null, ...(def.specializations ?? [])];
        const rows = await tx
            .insert(talentSpecializations)
            .values(names.map((name) => ({ talentId: talent.id, name })))
            .returning();
        for (const row of rows) {
            talentSpecIds.set(specKey(def.name, row.name), row.id);
        }
    }
    const talentSpecId = (key: string) => lookup(talentSpecIds, key);

    // races
    const raceIds = new Map<string, number>();
    for (const def of RACES) {
        const race = one(
            await tx
                .insert(races)
                .values({
                    name: def.name,
                    fate: def.fate,
                    resilience: def.resilience,
                    extraPoints: def.extraPoints,
                    movement: def.movement,
                    woundsUseStrength: def.woundsUseStrength,
                })
                .returning(),
        );
        raceIds.set(def.name, race.id);
        await tx.insert(raceCharacteristics).values(
            CHARACTERISTICS.map((name, i) => ({
                raceId: race.id,
                characteristicId: characteristicId(name),
                modifier: def.characteristics[i] ?? 0,
            })),
        );
        await tx.insert(raceAbilities).values(
            def.abilities.map((key) => ({
                raceId: race.id,
                specializationId: abilitySpecId(key),
            })),
        );
        await tx.insert(raceTalents).values(
            def.talents.map((key) => ({
                raceId: race.id,
                specializationId: talentSpecId(key),
            })),
        );
        for (const options of def.talentChoices) {
            const group = one(
                await tx
                    .insert(raceTalentGroups)
                    .values({ raceId: race.id })
                    .returning(),
            );
            await tx.insert(raceTalentGroupOptions).values(
                options.map((key) => ({
                    raceTalentGroupId: group.id,
                    specializationId: talentSpecId(key),
                })),
            );
        }
        if (def.randomTalents > 0) {
            await tx
                .insert(raceRandomTalents)
                .values({ raceId: race.id, count: def.randomTalents });
        }
    }

    // classes and careers
    const classIds = new Map<string, number>();
    for (const name of CLASSES) {
        const row = one(await tx.insert(classes).values({ name }).returning());
        classIds.set(name, row.id);
    }
    const careerIds = new Map<string, number>();
    for (const def of CAREERS) {
        const career = one(
            await tx
                .insert(careers)
                .values({
                    name: def.name,
                    classId: lookup(classIds, def.class),
                })
                .returning(),
        );
        careerIds.set(def.name, career.id);
        // choice groups are numbered per career
        let choiceGroup = 0;
        for (const [i, level] of def.levels.entries()) {
            const levelNumber = i + 1;
            await tx.insert(careerStatus).values({
                careerId: career.id,
                level: levelNumber,
                tierId: lookup(tierIds, level.tier),
                standing: level.standing,
                name: level.name,
            });
            await tx.insert(careerCharacteristics).values(
                level.characteristics.map((name) => ({
                    careerId: career.id,
                    characteristicId: characteristicId(name),
                    level: levelNumber,
                })),
            );
            const abilityRows = level.abilities.flatMap((entry) => {
                const group = Array.isArray(entry) ? ++choiceGroup : null;
                return (Array.isArray(entry) ? entry : [entry]).map((key) => ({
                    careerId: career.id,
                    specializationId: abilitySpecId(key),
                    level: levelNumber,
                    choiceGroup: group,
                }));
            });
            await tx.insert(careerAbilities).values(abilityRows);
            const talentRows = level.talents.flatMap((entry) => {
                const group = Array.isArray(entry) ? ++choiceGroup : null;
                return (Array.isArray(entry) ? entry : [entry]).map((key) => ({
                    careerId: career.id,
                    specializationId: talentSpecId(key),
                    level: levelNumber,
                    choiceGroup: group,
                }));
            });
            await tx.insert(careerTalents).values(talentRows);
        }
    }

    // item qualities, weapons and armour
    const qualityIds = new Map<string, number>();
    for (const def of ITEM_QUALITIES) {
        const row = one(
            await tx
                .insert(itemQualities)
                .values({
                    name: def.name,
                    kind: def.kind,
                    graded: def.graded ?? false,
                    appliesTo: def.appliesTo,
                    description: def.description,
                })
                .returning(),
        );
        qualityIds.set(def.name, row.id);
    }
    const toQualityRows = (qualities: [string, number?][] = []) =>
        qualities.map(([name, grade]) => ({
            qualityId: lookup(qualityIds, name),
            grade: grade ?? null,
        }));

    const weaponRows = new Map<
        string,
        {
            row: typeof weapons.$inferSelect;
            qualities: { qualityId: number; grade: number | null }[];
        }
    >();
    for (const def of WEAPONS) {
        const row = one(
            await tx
                .insert(weapons)
                .values({
                    name: def.name,
                    group: def.group,
                    kind: def.kind,
                    twoHanded: def.twoHanded ?? false,
                    reach: def.reach ?? null,
                    range: def.range ?? null,
                    damage: def.damage,
                    damageAddsSb: def.damageAddsSb,
                    encumbrance: def.encumbrance,
                    ...priceColumns(def.price),
                    availability: def.availability,
                })
                .returning(),
        );
        const qualities = toQualityRows(def.qualities);
        if (qualities.length > 0) {
            await tx
                .insert(weaponQualities)
                .values(qualities.map((q) => ({ ...q, weaponId: row.id })));
        }
        weaponRows.set(def.name, { row, qualities });
    }

    const armourRows = new Map<
        string,
        {
            row: typeof armour.$inferSelect;
            qualities: { qualityId: number; grade: number | null }[];
        }
    >();
    for (const def of ARMOUR) {
        const row = one(
            await tx
                .insert(armour)
                .values({
                    name: def.name,
                    group: def.group,
                    coversHead: def.head ?? false,
                    coversArms: def.arms ?? false,
                    coversBody: def.body ?? false,
                    coversLegs: def.legs ?? false,
                    ap: def.ap,
                    penalty: def.penalty ?? null,
                    encumbrance: def.encumbrance,
                    ...priceColumns(def.price),
                    availability: def.availability,
                })
                .returning(),
        );
        const qualities = toQualityRows(def.qualities);
        if (qualities.length > 0) {
            await tx
                .insert(armourQualities)
                .values(qualities.map((q) => ({ ...q, armourId: row.id })));
        }
        armourRows.set(def.name, { row, qualities });
    }

    // faith: blessings are shared by the cults, miracles belong to one
    const blessingIds = new Map<string, number>();
    for (const def of BLESSINGS) {
        const row = one(await tx.insert(blessings).values(def).returning());
        blessingIds.set(def.name, row.id);
    }
    const miracleIds = new Map<string, number>();
    for (const def of CULTS) {
        const cult = one(
            await tx
                .insert(cults)
                .values({
                    name: def.name,
                    blessingSpecializationId: talentSpecId(
                        `Benedizione (Sapere Divino)|${def.name}`,
                    ),
                    invocationSpecializationId: talentSpecId(
                        `Invocazione (Sapere Divino)|${def.name}`,
                    ),
                })
                .returning(),
        );
        await tx.insert(cultBlessings).values(
            def.blessings.map((name) => ({
                cultId: cult.id,
                blessingId: lookup(blessingIds, name),
            })),
        );
        const rows = await tx
            .insert(miracles)
            .values(def.miracles.map((m) => ({ ...m, cultId: cult.id })))
            .returning();
        for (const row of rows) {
            miracleIds.set(row.name, row.id);
        }
    }

    // magic: petty and arcane spells have no lore
    const insertSpells = async (defs: SpellDef[], loreId: number | null) => {
        await tx.insert(spells).values(defs.map((s) => ({ ...s, loreId })));
    };
    await insertSpells(MINOR_SPELLS, null);
    await insertSpells(ARCANE_SPELLS, null);
    for (const def of LORES) {
        const lore = one(
            await tx
                .insert(lores)
                .values({
                    name: def.name,
                    specializationId: talentSpecId(
                        `Magia Arcana (Sapere)|${def.specialization}`,
                    ),
                    windSpecializationId: abilitySpecId(
                        `Incanalare|${def.wind}`,
                    ),
                    description: def.description,
                    ingredients: def.ingredients,
                })
                .returning(),
        );
        await insertSpells(def.spells, lore.id);
    }

    return {
        characteristicId,
        tierIds,
        abilitySpecId,
        talentSpecId,
        raceIds,
        careerIds,
        weaponRows,
        armourRows,
        miracleIds,
    };
}

async function seedUsersAndCharacter(tx: Tx, catalogue: Catalogue) {
    const masterRole = one(
        await tx.insert(roles).values({ name: 'master' }).returning(),
    );
    const playerRole = one(
        await tx.insert(roles).values({ name: 'player' }).returning(),
    );
    const master = one(
        await tx
            .insert(users)
            .values({ userId: DEMO_MASTER_USER_ID })
            .returning(),
    );
    const player = one(
        await tx
            .insert(users)
            .values({ userId: DEMO_PLAYER_USER_ID })
            .returning(),
    );
    await tx.insert(userRoles).values([
        { userId: master.id, roleId: masterRole.id },
        { userId: player.id, roleId: playerRole.id },
    ]);

    const def = DEMO_CHARACTER;
    const race = lookup(new Map(RACES.map((r) => [r.name, r])), def.race);
    const current = def.careers[def.careers.length - 1];
    if (!current) {
        throw new Error('demo character without career');
    }
    const currentCareer = lookup(
        new Map(CAREERS.map((c) => [c.name, c])),
        current.career,
    );
    const currentLevel = currentCareer.levels[current.level - 1];
    if (!currentLevel) {
        throw new Error(`${current.career} has no level ${current.level}`);
    }

    const characteristicOf = (name: string) => {
        const value = def.characteristics[name];
        if (!value) {
            throw new Error(`demo character without ${name}`);
        }
        return value;
    };

    // the max of the pools is computed as the sheet does
    const max = computePoolMaxes({
        woundsUseStrength: race.woundsUseStrength,
        characteristics: CHARACTERISTICS.map((name) => ({
            name,
            ...characteristicOf(name),
        })),
        talents: def.talents.map((key) => ({
            name: key.split('|')[0] ?? key,
            advancement: 1,
        })),
        fate: def.fate,
        resilience: def.resilience,
    });

    const character = one(
        await tx
            .insert(characters)
            .values({
                userId: player.id,
                name: def.name,
                raceId: lookup(catalogue.raceIds, def.race),
                movement: race.movement,
                healthCurrent: max.health - def.woundsTaken,
                fate: def.fate,
                fortuneCurrent: max.fortune - def.fortuneSpent,
                resilience: def.resilience,
                resolveCurrent: max.resolve,
                extraPoints: def.extraPoints,
                expActual: def.expActual,
                expSpent: def.expSpent,
                moneyGold: def.money.gold,
                moneySilver: def.money.silver,
                moneyCopper: def.money.copper,
                tierId: lookup(catalogue.tierIds, currentLevel.tier),
                standing: currentLevel.standing,
                sin: def.sin,
            })
            .returning(),
    );
    const characterId = character.id;

    await tx.insert(characterCharacteristics).values(
        CHARACTERISTICS.map((name) => ({
            characterId,
            characteristicId: catalogue.characteristicId(name),
            ...characteristicOf(name),
        })),
    );
    await tx.insert(characterCareers).values(
        def.careers.map(({ career, level }, i) => ({
            characterId,
            careerId: lookup(catalogue.careerIds, career),
            level,
            order: i + 1,
        })),
    );
    await tx.insert(characterAbilities).values(
        def.abilities.map(([key, advancement]) => ({
            characterId,
            specializationId: catalogue.abilitySpecId(key),
            advancement,
        })),
    );
    await tx.insert(characterTalents).values(
        def.talents.map((key) => ({
            characterId,
            specializationId: catalogue.talentSpecId(key),
            advancement: 1,
        })),
    );
    await tx.insert(characterMiracles).values(
        def.miracles.map((name) => ({
            characterId,
            miracleId: lookup(catalogue.miracleIds, name),
        })),
    );
    await tx.insert(characterItems).values(
        def.items.map((item) => ({
            characterId,
            name: item.name,
            quantity: item.quantity,
            ...priceColumns(item.price),
        })),
    );

    // weapons and armour are copied from the catalogue, as the app does
    for (const { name, wielded } of def.weapons) {
        const { row, qualities } = lookup(catalogue.weaponRows, name);
        const weapon = one(
            await tx
                .insert(characterWeapons)
                .values({
                    characterId,
                    weaponId: row.id,
                    name: row.name,
                    group: row.group,
                    kind: row.kind,
                    twoHanded: row.twoHanded,
                    reach: row.reach,
                    range: row.range,
                    damage: row.damage,
                    damageAddsSb: row.damageAddsSb,
                    priceGold: row.priceGold,
                    priceSilver: row.priceSilver,
                    priceCopper: row.priceCopper,
                    notes: row.notes,
                    wielded,
                })
                .returning(),
        );
        if (qualities.length > 0) {
            await tx.insert(characterWeaponQualities).values(
                qualities.map((q) => ({
                    ...q,
                    characterWeaponId: weapon.id,
                })),
            );
        }
    }
    for (const { name, worn } of def.armour) {
        const { row, qualities } = lookup(catalogue.armourRows, name);
        const piece = one(
            await tx
                .insert(characterArmour)
                .values({
                    characterId,
                    armourId: row.id,
                    name: row.name,
                    group: row.group,
                    coversHead: row.coversHead,
                    coversArms: row.coversArms,
                    coversBody: row.coversBody,
                    coversLegs: row.coversLegs,
                    ap: row.ap,
                    penalty: row.penalty,
                    priceGold: row.priceGold,
                    priceSilver: row.priceSilver,
                    priceCopper: row.priceCopper,
                    notes: row.notes,
                    worn,
                })
                .returning(),
        );
        if (qualities.length > 0) {
            await tx.insert(characterArmourQualities).values(
                qualities.map((q) => ({
                    ...q,
                    characterArmourId: piece.id,
                })),
            );
        }
    }
}
