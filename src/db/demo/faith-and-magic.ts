// Demo data (invented): Blessings, cults, spells and lores.
import type { SpellKind } from '@/db/schema/spells.schema.js';

import { GOD_MERCY, GOD_STORM } from './abilities-and-talents.js';

export type PrayerDef = {
    name: string;
    range: string;
    targets: string;
    duration: string;
    description: string;
};

export const BLESSINGS: PrayerDef[] = [
    {
        name: 'Grazia del Ristoro',
        range: '6m',
        targets: '1',
        duration: 'Istantanea',
        description:
            'Il bersaglio recupera 1 Ferita e si sente sollevato dalla stanchezza.',
    },
    {
        name: 'Grazia della Fermezza',
        range: '6m',
        targets: '1',
        duration: '6 Round',
        description:
            'Il bersaglio ottiene +10 al prossimo test per resistere alla paura.',
    },
    {
        name: 'Grazia del Passo Sicuro',
        range: '6m',
        targets: '1',
        duration: '6 Round',
        description:
            'Il bersaglio ottiene +10 al prossimo test per non cadere o scivolare.',
    },
    {
        name: 'Grazia della Lama Retta',
        range: '6m',
        targets: '1',
        duration: '6 Round',
        description:
            'Il prossimo attacco in mischia del bersaglio ottiene +1 Successo, se riesce.',
    },
];

export type CultDef = {
    name: string;
    blessings: string[];
    miracles: PrayerDef[];
};

export const CULTS: CultDef[] = [
    {
        name: GOD_MERCY,
        blessings: [
            'Grazia del Ristoro',
            'Grazia della Fermezza',
            'Grazia del Passo Sicuro',
        ],
        miracles: [
            {
                name: 'Mani che Leniscono',
                range: 'Tocco',
                targets: '1',
                duration: 'Istantanea',
                description:
                    'Il bersaglio recupera tante Ferite quanto il Bonus Socialità del sacerdote.',
            },
            {
                name: 'Velo di Quiete',
                range: 'Socialità metri',
                targets: 'Bonus Socialità persone',
                duration: 'Bonus Socialità Round',
                description:
                    'Chi è nell’area perde ogni voglia di combattere, a meno che non venga attaccato.',
            },
            {
                name: 'Lume nella Notte',
                range: 'Sé Stessi',
                targets: 'Sé Stessi',
                duration: '1 ora',
                description:
                    'Una luce calda e tranquilla circonda il sacerdote e rischiara 10 metri intorno a lui.',
            },
        ],
    },
    {
        name: GOD_STORM,
        blessings: [
            'Grazia della Fermezza',
            'Grazia del Passo Sicuro',
            'Grazia della Lama Retta',
        ],
        miracles: [
            {
                name: 'Voce del Tuono',
                range: 'Socialità metri',
                targets: 'Tutti nell’area',
                duration: 'Istantanea',
                description:
                    'Un boato assordante: chi lo sente deve superare un test di Sangue Freddo o restare frastornato.',
            },
            {
                name: 'Raffica',
                range: 'Bonus Volontà × 4 metri',
                targets: '1',
                duration: 'Istantanea',
                description:
                    'Un colpo di vento scaraventa a terra il bersaglio, a meno che non superi un test di Forza.',
            },
            {
                name: 'Cielo Clemente',
                range: '1 km',
                targets: 'L’area',
                duration: 'Bonus Socialità ore',
                description:
                    'Pioggia e vento si placano intorno al sacerdote e ai suoi compagni di viaggio.',
            },
        ],
    },
];

export type SpellDef = PrayerDef & { kind: SpellKind; cn: number };

export const MINOR_SPELLS: SpellDef[] = [
    {
        kind: 'minor',
        name: 'Scintilla',
        cn: 0,
        range: 'Tocco',
        targets: '1 oggetto',
        duration: 'Istantanea',
        description: 'Accende una candela, una pipa o un piccolo fuoco.',
    },
    {
        kind: 'minor',
        name: 'Sussurro Lontano',
        cn: 0,
        range: 'Volontà metri',
        targets: '1',
        duration: 'Istantanea',
        description: 'Fa arrivare una breve frase all’orecchio del bersaglio.',
    },
    {
        kind: 'minor',
        name: 'Mano Pulita',
        cn: 0,
        range: 'Tocco',
        targets: '1 oggetto',
        duration: 'Istantanea',
        description: 'Toglie sporco e macchie da un oggetto o da un indumento.',
    },
];

export const ARCANE_SPELLS: SpellDef[] = [
    {
        kind: 'arcane',
        name: 'Dardo Arcano',
        cn: 4,
        range: 'Volontà metri',
        targets: '1',
        duration: 'Istantanea',
        description:
            'Un dardo di energia colpisce il bersaglio con Danno +Bonus Volontà.',
    },
    {
        kind: 'arcane',
        name: 'Scudo Invisibile',
        cn: 3,
        range: 'Sé Stessi',
        targets: 'Sé Stessi',
        duration: 'Bonus Volontà Round',
        description:
            'Una barriera tenue aggiunge 1 Punto Armatura a ogni locazione.',
    },
];

export type LoreDef = {
    name: string;
    /** the specialization of Magia Arcana (Sapere) */
    specialization: string;
    /** the specialization of Incanalare */
    wind: string;
    description: string;
    ingredients: string;
    spells: SpellDef[];
};

export const LORES: LoreDef[] = [
    {
        name: 'Sapere della Cenere',
        specialization: 'Cenere',
        wind: 'Ignar',
        description:
            'Gli incantesimi della Cenere bruciano e consumano: chi ne è colpito resta segnato da una fuliggine che non si lava.',
        ingredients: 'Carbone di quercia, polvere di zolfo, braci spente.',
        spells: [
            {
                kind: 'lore',
                name: 'Lingua di Brace',
                cn: 5,
                range: 'Volontà metri',
                targets: '1',
                duration: 'Istantanea',
                description:
                    'Una fiammata colpisce il bersaglio con Danno +6 e può incendiarne i vestiti.',
            },
            {
                kind: 'lore',
                name: 'Velo di Fumo',
                cn: 4,
                range: 'Volontà metri',
                targets: 'Area di Bonus Volontà metri',
                duration: 'Bonus Volontà Round',
                description:
                    'Un fumo denso e grigio nasconde l’area: chi è dentro vede a malapena a un passo.',
            },
        ],
    },
    {
        name: 'Sapere dei Rovi',
        specialization: 'Rovi',
        wind: 'Verdh',
        description:
            'Gli incantesimi dei Rovi risvegliano piante e radici, più forti dove la terra è viva e umida.',
        ingredients: 'Semi, foglie fresche, una manciata di terra di bosco.',
        spells: [
            {
                kind: 'lore',
                name: 'Abbraccio di Spine',
                cn: 6,
                range: 'Volontà metri',
                targets: '1',
                duration: 'Bonus Volontà Round',
                description:
                    'Rovi spinosi spuntano dal terreno e trattengono il bersaglio, che deve liberarsi con un test di Forza.',
            },
            {
                kind: 'lore',
                name: 'Linfa Ristoratrice',
                cn: 5,
                range: 'Tocco',
                targets: '1',
                duration: 'Istantanea',
                description:
                    'Il bersaglio recupera tante Ferite quanto il Bonus Volontà dell’incantatore.',
            },
        ],
    },
];
