/**
 * Initiative order (core rulebook p. 156): highest Initiative first; on a tie, highest
 * Agility; on a tie again, an opposed Agility test (highest SL); still tied, the order
 * among those combatants is random.
 */

/** A number in [0, 1), like Math.random. */
export type RandomSource = () => number;

export type Combatant = { value: number; agility: number };

/** Highest Initiative, then highest Agility; equal ones keep their relative order. */
export function byInitiative(a: Combatant, b: Combatant): number {
    return b.value - a.value || b.agility - a.agility;
}

/**
 * Sorts by Initiative and Agility, then settles each group still tied with an opposed
 * Agility test. `contested` picks the groups to settle: by default all of them; a group
 * it rejects keeps its current relative order.
 */
export function orderCombatants<T extends Combatant>(
    combatants: T[],
    random: RandomSource,
    contested: (group: T[]) => boolean = () => true,
): T[] {
    const sorted = [...combatants].sort(byInitiative);
    const result: T[] = [];
    for (let start = 0; start < sorted.length;) {
        let end = start + 1;
        while (
            end < sorted.length &&
            byInitiative(sorted[start]!, sorted[end]!) === 0
        ) {
            end++;
        }
        const group = sorted.slice(start, end);
        result.push(
            ...(group.length > 1 && contested(group)
                ? opposedAgilityTest(group, random)
                : group),
        );
        start = end;
    }
    return result;
}

type TestResult = { success: boolean; sl: number };

/**
 * Every combatant of the group (same Agility) rolls an Agility test: the highest SL goes
 * first, a success before a failure with the same SL; still tied, the order is random.
 */
export function opposedAgilityTest<T extends Combatant>(
    group: T[],
    random: RandomSource,
): T[] {
    const rolled = group.map((combatant) => ({
        combatant,
        result: agilityTest(combatant.agility, rollD100(random)),
    }));
    const compare = (a: TestResult, b: TestResult) =>
        b.sl - a.sl || Number(b.success) - Number(a.success);
    rolled.sort((a, b) => compare(a.result, b.result));

    const result: T[] = [];
    for (let start = 0; start < rolled.length;) {
        let end = start + 1;
        while (
            end < rolled.length &&
            compare(rolled[start]!.result, rolled[end]!.result) === 0
        ) {
            end++;
        }
        result.push(
            ...shuffle(
                rolled.slice(start, end).map((r) => r.combatant),
                random,
            ),
        );
        start = end;
    }
    return result;
}

/** Two d10s, tens and units: 1-100, "00" being 100. */
export function rollD100(random: RandomSource): number {
    const tens = Math.floor(random() * 10);
    const units = Math.floor(random() * 10);
    return tens * 10 + units || 100;
}

/**
 * A dramatic test (p. 152-153): SL = tens of the target - tens of the roll; 01-05 always
 * succeeds (at least +1 SL), 96-00 always fails (at most -1 SL).
 */
export function agilityTest(target: number, roll: number): TestResult {
    const success = roll <= 5 ? true : roll >= 96 ? false : roll <= target;
    let sl = Math.floor(target / 10) - Math.floor(roll / 10);
    if (roll <= 5) sl = Math.max(1, sl);
    if (roll >= 96) sl = Math.min(-1, sl);
    return { success, sl };
}

/** Fisher-Yates. */
export function shuffle<T>(items: T[], random: RandomSource): T[] {
    const result = [...items];
    for (let i = result.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));
        [result[i], result[j]] = [result[j]!, result[i]!];
    }
    return result;
}
