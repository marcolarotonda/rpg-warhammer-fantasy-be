import { characteristicTalentBonus } from '@/service/characteristic-talents.js';
import { describe, expect, it } from 'vitest';

describe('characteristicTalentBonus', () => {
    it('is +5 for the talent of the characteristic', () => {
        const talents = [
            { name: 'Forzuto', advancement: 1 },
            { name: 'Gagliardo', advancement: 2 },
        ];

        expect(characteristicTalentBonus('Forza', talents)).toBe(5);
        expect(characteristicTalentBonus('Resistenza', talents)).toBe(0);
    });

    it('is 0 without talents', () => {
        expect(characteristicTalentBonus('Socialità', [])).toBe(0);
    });
});
