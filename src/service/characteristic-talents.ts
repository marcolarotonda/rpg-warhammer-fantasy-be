/**
 * Talents that give +5 to the base of a characteristic ("non conta per gli
 * Avanzamenti"): never stored, added wherever the characteristic is used.
 */

/** The talent that raises each characteristic, by characteristic name. */
export const CHARACTERISTIC_TALENTS: Record<string, string> = {
    'Abilità di Combattimento': 'Guerriero Nato',
    'Abilità Balistica': 'Tiratore',
    Forza: 'Forzuto',
    Resistenza: 'Saldo',
    Iniziativa: 'Acuto',
    Agilità: 'Riflessi Fulminei',
    Destrezza: 'Dita Agili',
    Intelligenza: 'Buon Senso',
    Volontà: 'Razionale',
    Socialità: 'Cortese',
};

export const BONUS_PER_ADVANCE = 5;

/** What the talents add to a characteristic: +5 for each advance (max 1 by the rules). */
export function characteristicTalentBonus(
    characteristic: string,
    talents: { name: string; advancement: number }[],
): number {
    const talent = CHARACTERISTIC_TALENTS[characteristic];
    if (talent === undefined) {
        return 0;
    }
    return (
        BONUS_PER_ADVANCE *
        talents
            .filter((t) => t.name === talent)
            .reduce((sum, t) => sum + t.advancement, 0)
    );
}

/** The talent behind the bonus of a characteristic, when the character has it. */
export function characteristicTalentSource(
    characteristic: string,
    talents: { name: string; advancement: number }[],
): string | null {
    const talent = CHARACTERISTIC_TALENTS[characteristic];
    return talent !== undefined && talents.some((t) => t.name === talent)
        ? talent
        : null;
}
