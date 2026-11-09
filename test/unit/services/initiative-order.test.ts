import {
    type RandomSource,
    agilityTest,
    orderCombatants,
    rollD100,
    shuffle,
} from '@/service/initiative-order.js';
import { describe, expect, it } from 'vitest';

/** Returns the given numbers in order, as Math.random would. */
function sequence(...values: number[]): RandomSource {
    let i = 0;
    return () => {
        if (i >= values.length) throw new Error('random called too many times');
        return values[i++]!;
    };
}

/** The d100 roll `value` (1-100) as the two random draws of its dice. */
function d100(value: number): number[] {
    const n = value % 100;
    return [Math.floor(n / 10) / 10 + 0.01, (n % 10) / 10 + 0.01];
}

const names = (list: { combatant: string }[]) => list.map((c) => c.combatant);

describe('rollD100', () => {
    it('reads tens and units, 00 as 100', () => {
        expect(rollD100(sequence(...d100(42)))).toBe(42);
        expect(rollD100(sequence(...d100(7)))).toBe(7);
        expect(rollD100(sequence(...d100(100)))).toBe(100);
    });
});

describe('agilityTest', () => {
    it.each([
        [29, 41, true, 2],
        [82, 39, false, -5],
        [46, 45, false, 0],
        [3, 2, true, 1],
        [97, 120, false, -1],
    ])('roll %i against %i', (roll, target, success, sl) => {
        expect(agilityTest(target, roll)).toEqual({ success, sl });
    });
});

describe('orderCombatants', () => {
    it('sorts by Initiative, then Agility, with no roll', () => {
        const ordered = orderCombatants(
            [
                { combatant: 'Perdita', value: 33, agility: 40 },
                { combatant: 'Tollich', value: 38, agility: 30 },
                { combatant: 'Cultista', value: 35, agility: 30 },
                { combatant: 'Molli', value: 35, agility: 45 },
            ],
            sequence(),
        );

        expect(names(ordered)).toEqual([
            'Tollich',
            'Molli',
            'Cultista',
            'Perdita',
        ]);
    });

    it('settles a tie on both with an opposed Agility test', () => {
        const ordered = orderCombatants(
            [
                { combatant: 'A', value: 35, agility: 40 },
                { combatant: 'B', value: 35, agility: 40 },
                { combatant: 'C', value: 50, agility: 10 },
            ],
            // A rolls 72 (-3 SL), B rolls 15 (+3 SL)
            sequence(...d100(72), ...d100(15)),
        );

        expect(names(ordered)).toEqual(['C', 'B', 'A']);
    });

    it('puts a success before a failure with the same SL', () => {
        const ordered = orderCombatants(
            [
                { combatant: 'A', value: 35, agility: 45 },
                { combatant: 'B', value: 35, agility: 45 },
            ],
            // A rolls 47 (failure, -0), B rolls 42 (success, +0)
            sequence(...d100(47), ...d100(42)),
        );

        expect(names(ordered)).toEqual(['B', 'A']);
    });

    it('shuffles only the combatants still tied after the test', () => {
        const ordered = orderCombatants(
            [
                { combatant: 'A', value: 35, agility: 40 },
                { combatant: 'B', value: 35, agility: 40 },
                { combatant: 'C', value: 35, agility: 40 },
                { combatant: 'D', value: 20, agility: 40 },
            ],
            sequence(
                // A 31 (+1), B 85 (-4), C 33 (+1): A and C tied
                ...d100(31),
                ...d100(85),
                ...d100(33),
                // shuffle of [A, C]: j = floor(0 * 2) = 0, so they swap
                0,
            ),
        );

        expect(names(ordered)).toEqual(['C', 'A', 'B', 'D']);
    });

    it('leaves a group as it is when it is not contested', () => {
        const ordered = orderCombatants(
            [
                { combatant: 'A', value: 35, agility: 40 },
                { combatant: 'B', value: 35, agility: 40 },
            ],
            sequence(),
            () => false,
        );

        expect(names(ordered)).toEqual(['A', 'B']);
    });
});

describe('shuffle', () => {
    it('keeps every item', () => {
        expect(shuffle([1, 2, 3], Math.random).sort()).toEqual([1, 2, 3]);
    });
});
