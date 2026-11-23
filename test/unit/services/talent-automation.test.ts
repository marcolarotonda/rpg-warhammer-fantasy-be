import { talentAutomation } from '@/service/talent-automation.js';
import { describe, expect, it } from 'vitest';

describe('talentAutomation', () => {
    it('describes what the sheet computes for a talent', () => {
        expect(talentAutomation('Forzuto')).toBe(
            '+5 a Forza: già incluso nel Totale della caratteristica',
        );
        expect(talentAutomation('Piè Veloce')).toBe(
            '+1 al Movimento: già incluso',
        );
    });

    it('is null for a talent the player applies', () => {
        expect(talentAutomation('Gioco Sporco')).toBeNull();
    });
});
