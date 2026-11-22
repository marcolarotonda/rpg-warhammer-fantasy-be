import {
    type WoundsSource,
    adjustCurrentWounds,
    computeMaxWounds,
} from '@/service/wounds.js';
import { describe, expect, it } from 'vitest';

function source(
    changes: Partial<WoundsSource> = {},
    { strength = 34, toughness = 41, willpower = 29 } = {},
): WoundsSource {
    return {
        woundsUseStrength: true,
        characteristics: [
            { name: 'Forza', value: strength, advancement: 0 },
            { name: 'Resistenza', value: toughness - 3, advancement: 3 },
            { name: 'Volontà', value: willpower, advancement: 0 },
        ],
        talents: [],
        ...changes,
    };
}

describe('computeMaxWounds', () => {
    it('is SB + 2 × TB + WPB, with the advances in the bonuses', () => {
        // 3 + 2 × 4 + 2
        expect(computeMaxWounds(source())).toBe(13);
    });

    it('skips SB for a race without strength', () => {
        expect(computeMaxWounds(source({ woundsUseStrength: false }))).toBe(10);
    });

    it('adds TB for each advance of Gagliardo', () => {
        const talents = [
            { name: 'Gagliardo', advancement: 2 },
            { name: 'Fortunato', advancement: 3 },
        ];

        expect(computeMaxWounds(source({ talents }))).toBe(13 + 2 * 4);
    });

    it('throws when a characteristic of the formula is missing', () => {
        const characteristics = source().characteristics.filter(
            (c) => c.name !== 'Resistenza',
        );

        expect(() => computeMaxWounds(source({ characteristics }))).toThrow(
            'characteristic Resistenza not found',
        );
    });
});

describe('adjustCurrentWounds', () => {
    it('adds what the max gains', () => {
        expect(adjustCurrentWounds(10, 12, 15)).toBe(13);
    });

    it('caps to the new max when it drops below the current wounds', () => {
        expect(adjustCurrentWounds(10, 12, 8)).toBe(8);
    });

    it('keeps the current wounds when the max drops above them', () => {
        expect(adjustCurrentWounds(5, 12, 8)).toBe(5);
    });

    it('never goes above the new max', () => {
        expect(adjustCurrentWounds(20, 12, 15)).toBe(15);
    });
});
