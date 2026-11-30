// Demo data (invented): Classes, careers and races.
import {
    AB,
    AC,
    AG,
    DEX,
    FEL,
    I,
    INT,
    S,
    T,
    WP,
} from './abilities-and-talents.js';

export const CLASSES = ['Combattenti', 'Studiosi', 'Devoti', 'Furfanti'];

/**
 * A career level. Abilities and talents are "Nome" or "Nome|Specializzazione";
 * an array is a choice ("X o Y"): the player picks one.
 */
export type CareerLevelDef = {
    name: string;
    tier: string;
    standing: number;
    characteristics: string[];
    abilities: (string | string[])[];
    talents: (string | string[])[];
};

export type CareerDef = {
    name: string;
    class: string;
    levels: [CareerLevelDef, CareerLevelDef, CareerLevelDef, CareerLevelDef];
};

export const CAREERS: CareerDef[] = [
    {
        name: 'Guardia Carovaniera',
        class: 'Combattenti',
        levels: [
            {
                name: 'Scorta di Strada',
                tier: 'Bronzo',
                standing: 3,
                characteristics: [AC, T, I],
                abilities: [
                    'Mischia|Base',
                    'Scansare',
                    'Osservare',
                    'Tenacia',
                    'Bere Forte',
                    'Orientamento',
                    'Minacciare',
                    ['Mira|Archi', 'Mira|Balestre'],
                ],
                talents: [
                    'Colpo Pesante',
                    'Riflessi da Combattimento',
                    'Esperto (Terreno)',
                    'Saldo',
                ],
            },
            {
                name: 'Guardia Carovaniera',
                tier: 'Argento',
                standing: 1,
                characteristics: [S],
                abilities: [
                    'Mischia|Aste',
                    'Arrampicata',
                    'Sangue Freddo',
                    'Contrattare',
                ],
                talents: [
                    'Gagliardo',
                    'Guerriero Nato',
                    'Occhi di Gatto',
                    'Ricco di Risorse',
                ],
            },
            {
                name: 'Capo Scorta',
                tier: 'Argento',
                standing: 3,
                characteristics: [WP],
                abilities: ['Persuadere', 'Erudizione|Storia', 'Medicare'],
                talents: [
                    'Tiro Accurato',
                    'Risoluto',
                    ['Lingua Sciolta', 'Colpo Pesante'],
                ],
            },
            {
                name: 'Maestro di Carovana',
                tier: 'Argento',
                standing: 5,
                characteristics: [FEL],
                abilities: ['Linguaggio|Montano', 'Furtività|Campagna'],
                talents: [
                    'Fortunato',
                    'Riflessi Fulminei',
                    'Forzuto',
                    'Alfabetizzato',
                ],
            },
        ],
    },
    {
        name: "Studioso dell'Arcano",
        class: 'Studiosi',
        levels: [
            {
                name: 'Allievo',
                tier: 'Bronzo',
                standing: 3,
                characteristics: [INT, WP, DEX],
                abilities: [
                    'Incanalare',
                    'Linguaggio|Magico',
                    'Erudizione|Arcano',
                    'Sangue Freddo',
                    'Osservare',
                    'Scansare',
                    'Contrattare',
                    'Mestiere|Erborista',
                ],
                talents: [
                    'Magia Minore',
                    'Alfabetizzato',
                    'Occhi di Gatto',
                    'Razionale',
                ],
            },
            {
                name: 'Studioso',
                tier: 'Argento',
                standing: 3,
                characteristics: [I],
                abilities: [
                    'Erudizione|Storia',
                    'Persuadere',
                    'Minacciare',
                    'Orientamento',
                ],
                talents: [
                    'Magia Arcana (Sapere)',
                    'Buon Senso',
                    'Acuto',
                    'Risoluto',
                ],
            },
            {
                name: 'Magister',
                tier: 'Oro',
                standing: 1,
                characteristics: [AG],
                abilities: ['Linguaggio|Antico', 'Mischia|Aste', 'Bere Forte'],
                talents: [
                    'Lingua Sciolta',
                    'Riflessi Fulminei',
                    'Fortunato',
                    'Ricco di Risorse',
                ],
            },
            {
                name: 'Arcimagister',
                tier: 'Oro',
                standing: 2,
                characteristics: [FEL],
                abilities: ['Erudizione|Erbe', 'Furtività|Città'],
                talents: ['Cortese', 'Dita Agili', 'Gagliardo', 'Saldo'],
            },
        ],
    },
    {
        name: 'Votato',
        class: 'Devoti',
        levels: [
            {
                name: 'Novizio',
                tier: 'Bronzo',
                standing: 2,
                characteristics: [T, WP, FEL],
                abilities: [
                    'Orazione',
                    'Erudizione|Teologia',
                    'Persuadere',
                    'Sangue Freddo',
                    'Medicare',
                    'Osservare',
                    'Tenacia',
                    'Mischia|Base',
                ],
                talents: [
                    'Benedizione (Sapere Divino)',
                    'Alfabetizzato',
                    'Cortese',
                    'Razionale',
                ],
            },
            {
                name: 'Votato',
                tier: 'Argento',
                standing: 1,
                characteristics: [I],
                abilities: [
                    'Linguaggio|Antico',
                    'Contrattare',
                    'Bere Forte',
                    'Scansare',
                ],
                talents: [
                    'Invocazione (Sapere Divino)',
                    'Risoluto',
                    'Lingua Sciolta',
                    'Fortunato',
                ],
            },
            {
                name: 'Officiante',
                tier: 'Argento',
                standing: 3,
                characteristics: [INT],
                abilities: ['Erudizione|Storia', 'Minacciare', 'Orientamento'],
                talents: [
                    'Saldo',
                    'Buon Senso',
                    ['Esperto (Terreno)|Boschi', 'Esperto (Terreno)|Paludi'],
                    'Gagliardo',
                ],
            },
            {
                name: 'Gran Officiante',
                tier: 'Oro',
                standing: 1,
                characteristics: [AC],
                abilities: ['Erudizione|Erbe', 'Arrampicata'],
                talents: [
                    'Ricco di Risorse',
                    'Riflessi Fulminei',
                    'Guerriero Nato',
                    'Acuto',
                ],
            },
        ],
    },
    {
        name: 'Lestofante',
        class: 'Furfanti',
        levels: [
            {
                name: 'Tagliaborse',
                tier: 'Bronzo',
                standing: 1,
                characteristics: [AG, DEX, I],
                abilities: [
                    'Furtività|Città',
                    'Scansare',
                    'Osservare',
                    'Persuadere',
                    'Contrattare',
                    'Forzare Serrature',
                    'Bere Forte',
                    'Arrampicata',
                ],
                talents: [
                    'Mani Leste',
                    'Occhi di Gatto',
                    'Dita Agili',
                    'Piè Veloce',
                ],
            },
            {
                name: 'Lestofante',
                tier: 'Bronzo',
                standing: 3,
                characteristics: [AB],
                abilities: [
                    'Mischia|Rissa',
                    'Mira|Fionde',
                    'Minacciare',
                    'Sangue Freddo',
                ],
                talents: ['Lingua Sciolta', 'Fortunato', 'Tiratore', 'Acuto'],
            },
            {
                name: 'Truffatore',
                tier: 'Argento',
                standing: 1,
                characteristics: [FEL],
                abilities: [
                    ['Linguaggio|Antico', 'Linguaggio|Montano'],
                    'Mestiere|Fabbro',
                    'Orientamento',
                ],
                talents: [
                    'Riflessi da Combattimento',
                    'Cortese',
                    'Esperto (Terreno)|Paludi',
                    'Mani Leste',
                ],
            },
            {
                name: 'Re dei Vicoli',
                tier: 'Argento',
                standing: 3,
                characteristics: [INT],
                abilities: ['Erudizione|Storia', 'Tenacia'],
                talents: [
                    'Ricco di Risorse',
                    'Riflessi Fulminei',
                    'Tiro Accurato',
                    'Colpo Pesante',
                ],
            },
        ],
    },
];

export type RaceDef = {
    name: string;
    fate: number;
    resilience: number;
    extraPoints: number;
    movement: number;
    woundsUseStrength: boolean;
    /** in the order of CHARACTERISTICS: the base before the 2d10 roll */
    characteristics: number[];
    abilities: string[];
    talents: string[];
    /** each one an "X o Y" choice */
    talentChoices: string[][];
    randomTalents: number;
};

export const RACES: RaceDef[] = [
    {
        name: 'Umano',
        fate: 2,
        resilience: 1,
        extraPoints: 3,
        movement: 4,
        woundsUseStrength: true,
        characteristics: [20, 20, 20, 20, 20, 20, 20, 20, 20, 20],
        abilities: [
            'Persuadere',
            'Contrattare',
            'Sangue Freddo',
            'Osservare',
            'Orientamento',
            'Minacciare',
            'Mischia|Base',
            'Mira|Archi',
            'Linguaggio|Montano',
            'Erudizione|Storia',
        ],
        talents: ['Destino Segnato'],
        talentChoices: [['Cortese', 'Buon Senso']],
        randomTalents: 3,
    },
    {
        name: 'Nano',
        fate: 0,
        resilience: 2,
        extraPoints: 2,
        movement: 3,
        woundsUseStrength: true,
        characteristics: [30, 20, 20, 30, 20, 10, 30, 20, 40, 10],
        abilities: [
            'Tenacia',
            'Bere Forte',
            'Sangue Freddo',
            'Mischia|Base',
            'Mestiere|Fabbro',
            'Erudizione|Storia',
            'Linguaggio|Montano',
            'Minacciare',
            'Osservare',
            'Contrattare',
        ],
        talents: ['Ostinato', 'Occhi di Gatto'],
        talentChoices: [
            ['Risoluto', 'Razionale'],
            ['Alfabetizzato', 'Colpo Pesante'],
        ],
        randomTalents: 0,
    },
    {
        name: 'Halfling',
        fate: 0,
        resilience: 2,
        extraPoints: 3,
        movement: 3,
        // max wounds without the Strength Bonus
        woundsUseStrength: false,
        characteristics: [10, 30, 10, 20, 20, 20, 30, 20, 30, 30],
        abilities: [
            'Furtività|Campagna',
            'Furtività|Città',
            'Bere Forte',
            'Scansare',
            'Persuadere',
            'Contrattare',
            'Osservare',
            'Mira|Fionde',
            'Mestiere|Erborista',
            'Forzare Serrature',
        ],
        talents: [
            'Piccola Statura',
            'Occhi di Gatto',
            'Esperto (Terreno)|Paludi',
        ],
        talentChoices: [],
        randomTalents: 2,
    },
];
