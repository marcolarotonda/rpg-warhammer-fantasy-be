import {
    BONUS_PER_ADVANCE,
    CHARACTERISTIC_TALENTS,
} from './characteristic-talents.js';

/**
 * The talents whose effect the sheet computes by itself, with what they do: shown to the
 * player, who then knows there is nothing to add by hand. Keep in line with where each
 * effect is applied (backend: pools, initiative, characteristic talents; client: Tiro
 * Accurato on the weapon damage, Piè Veloce on the movement).
 */
const AUTOMATIC_TALENTS: Record<string, string> = {
    ...Object.fromEntries(
        Object.entries(CHARACTERISTIC_TALENTS).map(
            ([characteristic, talent]) => [
                talent,
                `+${BONUS_PER_ADVANCE} a ${characteristic}: già incluso nel Totale della caratteristica`,
            ],
        ),
    ),
    Gagliardo: '+Bonus Resistenza alle Ferite massime per grado: già incluso',
    Fortunato: '+1 alla Fortuna massima per grado: già incluso',
    Risoluto: '+1 alla Risolutezza massima per grado: già incluso',
    'Riflessi da Combattimento':
        "+10 all'Iniziativa per grado: già incluso quando si calcola l'iniziativa",
    'Tiro Accurato':
        '+1 al Danno delle armi a distanza per grado: già incluso nel Danno',
    'Piè Veloce': '+1 al Movimento: già incluso',
};

/** What the sheet computes for a talent; null when the player applies it. */
export function talentAutomation(talent: string): string | null {
    return AUTOMATIC_TALENTS[talent] ?? null;
}
