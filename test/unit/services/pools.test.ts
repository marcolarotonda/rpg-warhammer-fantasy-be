import {
    type PoolsSource,
    adjustCurrentPool,
    computeMaxWounds,
    computePoolMaxes,
} from '@/service/pools.js';
import { describe, expect, it } from 'vitest';

function source(
    changes: Partial<PoolsSource> = {},
    { strength = 34, toughness = 41, willpower = 29 } = {},
): PoolsSource {
    return {
        woundsUseStrength: true,
        characteristics: [
            { name: 'Forza', value: strength, advancement: 0 },
            { name: 'Resistenza', value: toughness - 3, advancement: 3 },
            { name: 'Volontà', value: willpower, advancement: 0 },
        ],
        talents: [],
        fate: 3,
        resilience: 2,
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

    it('counts the +5 talents in the bonuses', () => {
        // Saldo: toughness 41 → 46, TB still 4; Forzuto: strength 34 → 39, SB still 3;
        // Razionale: willpower 29 → 34, WPB 2 → 3
        const talents = [
            { name: 'Saldo', advancement: 1 },
            { name: 'Razionale', advancement: 1 },
        ];

        expect(computeMaxWounds(source({ talents }))).toBe(14);
        expect(
            computeMaxWounds(
                source(
                    { talents: [{ name: 'Forzuto', advancement: 1 }] },
                    { strength: 35 },
                ),
            ),
        ).toBe(14);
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

describe('computePoolMaxes', () => {
    it('is the fate for fortune and the resilience for resolve', () => {
        expect(computePoolMaxes(source())).toEqual({
            health: 13,
            fortune: 3,
            resolve: 2,
        });
    });

    it('adds the advances of Fortunato and Risoluto', () => {
        const talents = [
            { name: 'Fortunato', advancement: 2 },
            { name: 'Risoluto', advancement: 3 },
            { name: 'Gagliardo', advancement: 1 },
        ];

        expect(computePoolMaxes(source({ talents }))).toEqual({
            health: 17,
            fortune: 5,
            resolve: 5,
        });
    });
});

describe('adjustCurrentPool', () => {
    it('adds what the max gains', () => {
        expect(adjustCurrentPool(10, 12, 15)).toBe(13);
    });

    it('caps to the new max when it drops below the current value', () => {
        expect(adjustCurrentPool(10, 12, 8)).toBe(8);
    });

    it('keeps the current value when the max drops above it', () => {
        expect(adjustCurrentPool(5, 12, 8)).toBe(5);
    });

    it('never goes above the new max', () => {
        expect(adjustCurrentPool(20, 12, 15)).toBe(15);
    });
});
