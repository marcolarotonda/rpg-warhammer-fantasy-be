// Demo data (invented): The demo users and character.
import {
    AB,
    AC,
    AG,
    DEX,
    FEL,
    GOD_MERCY,
    I,
    INT,
    S,
    T,
    WP,
} from './abilities-and-talents.js';

/** The auth-server ids of the demo users. */
export const DEMO_MASTER_USER_ID = 'a0000000-0000-4000-8000-000000000001';
export const DEMO_PLAYER_USER_ID = 'a0000000-0000-4000-8000-000000000002';

/**
 * Brina Valdessa: a human who escorted caravans (Guardia Carovaniera, left at
 * level 1) and then took the vows of Vesmira (Votato, now at level 2).
 */
export const DEMO_CHARACTER = {
    name: 'Brina Valdessa',
    race: 'Umano',
    /** oldest first: the last one is the current career */
    careers: [
        { career: 'Guardia Carovaniera', level: 1 },
        { career: 'Votato', level: 2 },
    ],
    /** race base + 2d10, and the advances bought */
    characteristics: {
        [AC]: { value: 32, advancement: 5 },
        [AB]: { value: 29, advancement: 0 },
        [S]: { value: 31, advancement: 0 },
        [T]: { value: 34, advancement: 10 },
        [I]: { value: 30, advancement: 5 },
        [AG]: { value: 27, advancement: 0 },
        [DEX]: { value: 25, advancement: 0 },
        [INT]: { value: 28, advancement: 0 },
        [WP]: { value: 35, advancement: 5 },
        [FEL]: { value: 33, advancement: 5 },
    } as Partial<Record<string, { value: number; advancement: number }>>,
    abilities: [
        ['Mischia|Base', 10],
        ['Mira|Balestre', 5],
        ['Scansare', 8],
        ['Osservare', 10],
        ['Tenacia', 5],
        ['Bere Forte', 3],
        ['Orientamento', 5],
        ['Minacciare', 3],
        ['Orazione', 10],
        ['Erudizione|Teologia', 8],
        ['Persuadere', 8],
        ['Sangue Freddo', 5],
        ['Medicare', 5],
        ['Linguaggio|Antico', 3],
        ['Contrattare', 3],
    ] as [string, number][],
    talents: [
        // race: fixed, the choice and the three random ones
        'Destino Segnato',
        'Buon Senso',
        'Fortunato',
        'Occhi di Gatto',
        'Piè Veloce',
        // Guardia Carovaniera 1
        'Riflessi da Combattimento',
        // Votato 1 and 2
        `Benedizione (Sapere Divino)|${GOD_MERCY}`,
        'Alfabetizzato',
        `Invocazione (Sapere Divino)|${GOD_MERCY}`,
    ],
    /** the first miracle comes with Invocazione */
    miracles: ['Mani che Leniscono'],
    weapons: [
        { name: 'Mazza Ferrata', wielded: true },
        { name: 'Scudo Rotondo', wielded: true },
        { name: 'Balestra Leggera', wielded: false },
    ],
    armour: [
        { name: 'Giubba Imbottita', worn: true },
        { name: 'Cappuccio Imbottito', worn: true },
    ],
    items: [
        { name: 'Simbolo sacro di Vesmira', quantity: 1, price: { silver: 5 } },
        { name: 'Dardi per balestra', quantity: 12, price: { silver: 5 } },
        { name: 'Bende pulite', quantity: 4, price: { copper: 8 } },
        { name: 'Razioni da viaggio', quantity: 3, price: { copper: 15 } },
        { name: 'Lettera di presentazione del tempio', quantity: 1, price: {} },
    ],
    fate: 2,
    resilience: 1,
    extraPoints: 3,
    expActual: 140,
    expSpent: 860,
    money: { gold: 1, silver: 14, copper: 23 },
    sin: 1,
    /** below the max: the character took a few hits */
    woundsTaken: 3,
    fortuneSpent: 1,
};
