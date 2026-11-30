// Demo data (invented): Item qualities, weapons and armour.
import type { ItemQualityKind, ItemQualityScope } from '@/db/index.js';
import type { WeaponKind, WeaponReach } from '@/db/schema/weapons.schema.js';

export type QualityDef = {
    name: string;
    kind: ItemQualityKind;
    appliesTo: ItemQualityScope;
    graded?: boolean;
    description: string;
};

export const ITEM_QUALITIES: QualityDef[] = [
    // the sheet adds its grade to the Armour Points of a wielded shield
    {
        name: 'Scudo',
        kind: 'quality',
        appliesTo: 'weapon',
        graded: true,
        description:
            'Imbracciato, aggiunge il suo grado ai Punti Armatura di ogni locazione contro gli attacchi che si vedono arrivare.',
    },
    {
        name: 'Bilanciata',
        kind: 'quality',
        appliesTo: 'weapon',
        description:
            'Ben equilibrata in mano: +1 Successo agli attacchi riusciti.',
    },
    {
        name: 'Perforante',
        kind: 'quality',
        appliesTo: 'weapon',
        description: 'Trova le fessure: ignora 1 Punto Armatura del bersaglio.',
    },
    {
        name: 'Stordente',
        kind: 'quality',
        appliesTo: 'weapon',
        description:
            'Un colpo critico alla testa lascia il bersaglio frastornato per un round.',
    },
    {
        name: 'Parante',
        kind: 'quality',
        appliesTo: 'weapon',
        description: 'Comoda per deviare i colpi: +10 ai test per difendersi.',
    },
    {
        name: 'Caricamento',
        kind: 'flaw',
        appliesTo: 'weapon',
        graded: true,
        description:
            'Dopo ogni tiro servono tante azioni quanto il grado per prepararla di nuovo.',
    },
    {
        name: 'Sbilanciata',
        kind: 'flaw',
        appliesTo: 'weapon',
        description: 'Difficile da controllare: -1 Successo agli attacchi.',
    },
    {
        name: 'Pesante',
        kind: 'flaw',
        appliesTo: 'weapon',
        description:
            'Lenta da manovrare: chi la affronta ha +10 per difendersi.',
    },
    {
        name: 'Snodata',
        kind: 'quality',
        appliesTo: 'armour',
        description:
            'Segue i movimenti: si può indossare sotto altre protezioni.',
    },
    {
        name: 'Rinforzata',
        kind: 'quality',
        appliesTo: 'armour',
        description: 'I colpi critici non riducono i suoi Punti Armatura.',
    },
    {
        name: 'Copertura Parziale',
        kind: 'flaw',
        appliesTo: 'armour',
        description:
            'Protegge solo una parte della locazione: un attacco con risultato pari la ignora.',
    },
    {
        name: 'Giunture Esposte',
        kind: 'flaw',
        appliesTo: 'armour',
        description:
            'Le armi Perforanti ignorano del tutto i suoi Punti Armatura.',
    },
    {
        name: 'Robusta',
        kind: 'quality',
        appliesTo: 'any',
        graded: true,
        description:
            'Fatta per durare: ignora tanti danni all’oggetto quanto il suo grado.',
    },
    {
        name: 'Elegante',
        kind: 'quality',
        appliesTo: 'any',
        description: 'Un oggetto di pregio che fa buona impressione.',
    },
    {
        name: 'Malconcia',
        kind: 'flaw',
        appliesTo: 'any',
        description: 'Vecchia e rattoppata: si rompe al primo danno serio.',
    },
    {
        name: 'Ingombrante',
        kind: 'flaw',
        appliesTo: 'any',
        description: 'Scomoda da portare: conta 1 in più per l’Ingombro.',
    },
];

export type Price = { gold?: number; silver?: number; copper?: number };

export type WeaponDef = {
    name: string;
    group: string;
    kind: WeaponKind;
    twoHanded?: boolean;
    reach?: WeaponReach;
    range?: string;
    damage: number;
    damageAddsSb: boolean;
    encumbrance: number;
    price: Price;
    availability: string;
    qualities?: [string, number?][];
};

export const WEAPONS: WeaponDef[] = [
    {
        name: 'Mazza Ferrata',
        group: 'Base',
        kind: 'melee',
        reach: 'Media',
        damage: 4,
        damageAddsSb: true,
        encumbrance: 1,
        price: { gold: 1 },
        availability: 'Comune',
        qualities: [['Stordente']],
    },
    {
        name: 'Daga',
        group: 'Base',
        kind: 'melee',
        reach: 'Molto Corta',
        damage: 2,
        damageAddsSb: true,
        encumbrance: 0,
        price: { silver: 15 },
        availability: 'Comune',
    },
    {
        name: 'Scudo Rotondo',
        group: 'Base',
        kind: 'melee',
        reach: 'Molto Corta',
        damage: 2,
        damageAddsSb: true,
        encumbrance: 1,
        price: { gold: 2 },
        availability: 'Comune',
        qualities: [['Scudo', 2], ['Parante']],
    },
    {
        name: 'Falcione',
        group: 'Aste',
        kind: 'melee',
        twoHanded: true,
        reach: 'Lunga',
        damage: 5,
        damageAddsSb: true,
        encumbrance: 3,
        price: { gold: 3, silver: 5 },
        availability: 'Scarsa',
        qualities: [['Perforante'], ['Pesante']],
    },
    {
        name: 'Tirapugni',
        group: 'Rissa',
        kind: 'melee',
        reach: 'Personale',
        damage: 1,
        damageAddsSb: true,
        encumbrance: 0,
        price: { silver: 3 },
        availability: 'Comune',
    },
    {
        name: 'Arco Corto',
        group: 'Archi',
        kind: 'ranged',
        twoHanded: true,
        range: '50',
        damage: 3,
        damageAddsSb: false,
        encumbrance: 1,
        price: { gold: 4 },
        availability: 'Comune',
    },
    {
        name: 'Balestra Leggera',
        group: 'Balestre',
        kind: 'ranged',
        twoHanded: true,
        range: '60',
        damage: 8,
        damageAddsSb: false,
        encumbrance: 2,
        price: { gold: 5 },
        availability: 'Scarsa',
        qualities: [['Caricamento', 1], ['Bilanciata']],
    },
    {
        name: 'Fionda di Cuoio',
        group: 'Fionde',
        kind: 'ranged',
        range: 'BF×8',
        damage: 3,
        damageAddsSb: false,
        encumbrance: 0,
        price: { silver: 2 },
        availability: 'Comune',
        qualities: [['Sbilanciata']],
    },
];

export type ArmourDef = {
    name: string;
    group: string;
    head?: boolean;
    arms?: boolean;
    body?: boolean;
    legs?: boolean;
    ap: number;
    penalty?: string;
    encumbrance: number;
    price: Price;
    availability: string;
    qualities?: [string, number?][];
};

export const ARMOUR: ArmourDef[] = [
    {
        name: 'Cappuccio Imbottito',
        group: 'Stoffa Imbottita',
        head: true,
        ap: 1,
        encumbrance: 0,
        price: { silver: 6 },
        availability: 'Comune',
        qualities: [['Snodata']],
    },
    {
        name: 'Giubba Imbottita',
        group: 'Stoffa Imbottita',
        arms: true,
        body: true,
        ap: 1,
        encumbrance: 1,
        price: { silver: 14 },
        availability: 'Comune',
        qualities: [['Snodata']],
    },
    {
        name: 'Corsaletto di Cuoio',
        group: 'Cuoio',
        body: true,
        ap: 2,
        encumbrance: 2,
        price: { gold: 1, silver: 2 },
        availability: 'Comune',
    },
    {
        name: 'Schinieri di Cuoio',
        group: 'Cuoio',
        legs: true,
        ap: 1,
        encumbrance: 1,
        price: { silver: 12 },
        availability: 'Comune',
    },
    {
        name: 'Cotta ad Anelli',
        group: 'Anelli',
        arms: true,
        body: true,
        ap: 2,
        penalty: '-10 Furtività',
        encumbrance: 3,
        price: { gold: 3 },
        availability: 'Scarsa',
        qualities: [['Giunture Esposte']],
    },
    {
        name: 'Elmo a Calotta',
        group: 'Lamiera',
        head: true,
        ap: 2,
        penalty: '-10 Osservare',
        encumbrance: 1,
        price: { gold: 2 },
        availability: 'Scarsa',
        qualities: [['Rinforzata'], ['Copertura Parziale']],
    },
];
