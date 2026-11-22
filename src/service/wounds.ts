/** Characteristics used by the wounds formula, by name. */
const STRENGTH = 'Forza';
const TOUGHNESS = 'Resistenza';
const WILLPOWER = 'Volontà';
/** Talent that adds the toughness bonus to the max wounds, once per advance. */
const HARDY = 'Gagliardo';

/** What the max wounds depend on. */
export type WoundsSource = {
    woundsUseStrength: boolean;
    characteristics: { name: string; value: number; advancement: number }[];
    talents: { name: string; advancement: number }[];
};

/**
 * Max wounds = SB + 2×TB + WPB (races without strength skip SB), plus TB for
 * each advance of Gagliardo.
 */
export function computeMaxWounds(source: WoundsSource): number {
    const bonus = (name: string) => {
        const characteristic = source.characteristics.find(
            (c) => c.name === name,
        );
        if (!characteristic) {
            throw new Error(`characteristic ${name} not found`);
        }
        return Math.floor(
            (characteristic.value + characteristic.advancement) / 10,
        );
    };
    const toughness = bonus(TOUGHNESS);
    const strength = source.woundsUseStrength ? bonus(STRENGTH) : 0;
    const hardy = source.talents
        .filter((t) => t.name === HARDY)
        .reduce((sum, t) => sum + t.advancement, 0);
    return strength + 2 * toughness + bonus(WILLPOWER) + hardy * toughness;
}

/**
 * The current wounds once the max moved from `before` to `after`: what the
 * max gains is added to them, a loss only caps them to the new max.
 */
export function adjustCurrentWounds(
    current: number,
    before: number,
    after: number,
): number {
    const gained = Math.max(after - before, 0);
    return Math.min(current + gained, after);
}
