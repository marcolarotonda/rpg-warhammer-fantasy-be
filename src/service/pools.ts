import { characteristicTalentBonus } from './characteristic-talents.js';

/**
 * The pools of a character, shown as "current / max": wounds, fortune and
 * resolve. Their max is never stored: it follows from the sheet.
 */

/** Characteristics used by the wounds formula, by name. */
const STRENGTH = 'Forza';
const TOUGHNESS = 'Resistenza';
const WILLPOWER = 'Volontà';
/** Talent that adds the toughness bonus to the max wounds, once per advance. */
const HARDY = 'Gagliardo';
/** Talent that adds 1 to the max fortune, once per advance. */
const LUCK = 'Fortunato';
/** Talent that adds 1 to the max resolve, once per advance. */
const STRONG_MINDED = 'Risoluto';

export const POOLS = ['health', 'fortune', 'resolve'] as const;
export type Pool = (typeof POOLS)[number];

/** The stored current value of each pool. */
export const POOL_CURRENT_FIELDS = {
    health: 'healthCurrent',
    fortune: 'fortuneCurrent',
    resolve: 'resolveCurrent',
} as const satisfies Record<Pool, string>;

/** What the max of the pools depend on. */
export type PoolsSource = {
    woundsUseStrength: boolean;
    characteristics: { name: string; value: number; advancement: number }[];
    talents: { name: string; advancement: number }[];
    fate: number;
    resilience: number;
};

export type PoolMaxes = Record<Pool, number>;

export function computePoolMaxes(source: PoolsSource): PoolMaxes {
    return {
        health: computeMaxWounds(source),
        // the max of fortune is the fate (resolve: resilience), plus a talent
        fortune: source.fate + talentAdvances(source, LUCK),
        resolve: source.resilience + talentAdvances(source, STRONG_MINDED),
    };
}

/**
 * Max wounds = SB + 2×TB + WPB (races without strength skip SB), plus TB for
 * each advance of Gagliardo. The bonuses include the +5 talents (e.g. Saldo).
 */
export function computeMaxWounds(
    source: Pick<
        PoolsSource,
        'woundsUseStrength' | 'characteristics' | 'talents'
    >,
): number {
    const bonus = (name: string) => {
        const characteristic = source.characteristics.find(
            (c) => c.name === name,
        );
        if (!characteristic) {
            throw new Error(`characteristic ${name} not found`);
        }
        return Math.floor(
            (characteristic.value +
                characteristicTalentBonus(name, source.talents) +
                characteristic.advancement) /
                10,
        );
    };
    const toughness = bonus(TOUGHNESS);
    const strength = source.woundsUseStrength ? bonus(STRENGTH) : 0;
    const hardy = talentAdvances(source, HARDY);
    return strength + 2 * toughness + bonus(WILLPOWER) + hardy * toughness;
}

/**
 * The current value of a pool once its max moved from `before` to `after`:
 * what the max gains is added to it, a loss only caps it to the new max.
 */
export function adjustCurrentPool(
    current: number,
    before: number,
    after: number,
): number {
    const gained = Math.max(after - before, 0);
    return Math.min(current + gained, after);
}

function talentAdvances(
    source: Pick<PoolsSource, 'talents'>,
    name: string,
): number {
    return source.talents
        .filter((t) => t.name === name)
        .reduce((sum, t) => sum + t.advancement, 0);
}
