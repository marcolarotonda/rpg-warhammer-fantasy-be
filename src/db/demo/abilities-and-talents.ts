// Demo data (invented): Characteristics, tiers, abilities and talents.
/** The names the code uses (pools, initiative, magic, weapons): keep them. */
export const AC = 'Abilità di Combattimento';
export const AB = 'Abilità Balistica';
export const S = 'Forza';
export const T = 'Resistenza';
export const I = 'Iniziativa';
export const AG = 'Agilità';
export const DEX = 'Destrezza';
export const INT = 'Intelligenza';
export const WP = 'Volontà';
export const FEL = 'Socialità';
export const CHARACTERISTICS = [AC, AB, S, T, I, AG, DEX, INT, WP, FEL];

export const TIERS = ['Bronzo', 'Argento', 'Oro'];

export type AbilityDef = {
    name: string;
    characteristic: string;
    basic: boolean;
    /** grouped abilities have a generic row plus these specializations */
    specializations?: string[];
};

export const ABILITIES: AbilityDef[] = [
    // Mischia and Mira: the weapon groups are their specializations
    {
        name: 'Mischia',
        characteristic: AC,
        basic: true,
        specializations: ['Base', 'Aste', 'Rissa'],
    },
    {
        name: 'Mira',
        characteristic: AB,
        basic: false,
        specializations: ['Archi', 'Balestre', 'Fionde'],
    },
    { name: 'Scansare', characteristic: AG, basic: true },
    { name: 'Osservare', characteristic: I, basic: true },
    { name: 'Sangue Freddo', characteristic: WP, basic: true },
    { name: 'Tenacia', characteristic: T, basic: true },
    { name: 'Arrampicata', characteristic: S, basic: true },
    { name: 'Persuadere', characteristic: FEL, basic: true },
    { name: 'Contrattare', characteristic: FEL, basic: true },
    { name: 'Minacciare', characteristic: S, basic: true },
    { name: 'Bere Forte', characteristic: T, basic: true },
    { name: 'Orientamento', characteristic: I, basic: true },
    {
        name: 'Furtività',
        characteristic: AG,
        basic: true,
        specializations: ['Città', 'Campagna'],
    },
    {
        name: 'Erudizione',
        characteristic: INT,
        basic: false,
        specializations: ['Storia', 'Teologia', 'Erbe', 'Arcano'],
    },
    // Magico: the sheet looks it up for the casting tests
    {
        name: 'Linguaggio',
        characteristic: INT,
        basic: false,
        specializations: ['Magico', 'Antico', 'Montano'],
    },
    // its specializations are the Winds of the lores
    {
        name: 'Incanalare',
        characteristic: WP,
        basic: false,
        specializations: ['Ignar', 'Verdh'],
    },
    { name: 'Medicare', characteristic: INT, basic: false },
    { name: 'Orazione', characteristic: FEL, basic: false },
    { name: 'Forzare Serrature', characteristic: DEX, basic: false },
    {
        name: 'Mestiere',
        characteristic: DEX,
        basic: false,
        specializations: ['Fabbro', 'Erborista'],
    },
];

export type TalentDef = {
    name: string;
    description: string;
    maxType: 'fixed' | 'characteristic_bonus' | 'unlimited' | 'special';
    maxValue?: number;
    maxCharacteristic?: string;
    tests?: string;
    /** grouped talents have a generic row plus these specializations */
    specializations?: string[];
};

export const GOD_MERCY = 'Vesmira';
export const GOD_STORM = 'Brannoc';

export const TALENTS: TalentDef[] = [
    // +5 to a characteristic (characteristic-talents.ts)
    {
        name: 'Guerriero Nato',
        description:
            'Ha sempre avuto la mano pronta: la sua Abilità di Combattimento è più alta del normale.',
        maxType: 'fixed',
        maxValue: 1,
    },
    {
        name: 'Tiratore',
        description:
            'Occhio fermo e respiro lento: la sua Abilità Balistica è più alta del normale.',
        maxType: 'fixed',
        maxValue: 1,
    },
    {
        name: 'Forzuto',
        description:
            'Spalle larghe e braccia nodose: la sua Forza è più alta del normale.',
        maxType: 'fixed',
        maxValue: 1,
    },
    {
        name: 'Saldo',
        description:
            'Un fisico che regge fatiche e privazioni: la sua Resistenza è più alta del normale.',
        maxType: 'fixed',
        maxValue: 1,
    },
    {
        name: 'Acuto',
        description:
            'Coglie al volo ciò che accade intorno: la sua Iniziativa è più alta del normale.',
        maxType: 'fixed',
        maxValue: 1,
    },
    {
        name: 'Riflessi Fulminei',
        description:
            'Si muove prima ancora di pensarci: la sua Agilità è più alta del normale.',
        maxType: 'fixed',
        maxValue: 1,
    },
    {
        name: 'Dita Agili',
        description:
            'Mani sottili e precise: la sua Destrezza è più alta del normale.',
        maxType: 'fixed',
        maxValue: 1,
    },
    {
        name: 'Buon Senso',
        description:
            'Ragiona con calma e senza fretta: la sua Intelligenza è più alta del normale.',
        maxType: 'fixed',
        maxValue: 1,
    },
    {
        name: 'Razionale',
        description:
            'Difficile da scuotere o confondere: la sua Volontà è più alta del normale.',
        maxType: 'fixed',
        maxValue: 1,
    },
    {
        name: 'Cortese',
        description:
            'Modi garbati che aprono molte porte: la sua Socialità è più alta del normale.',
        maxType: 'fixed',
        maxValue: 1,
    },
    // pools, initiative, weapons and movement (pools.ts, initiative.service.ts, client)
    {
        name: 'Gagliardo',
        description:
            'Incassa colpi che stenderebbero chiunque: ogni grado aggiunge il Bonus Resistenza alle Ferite massime.',
        maxType: 'characteristic_bonus',
        maxCharacteristic: T,
    },
    {
        name: 'Fortunato',
        description:
            'La sorte sembra guardarlo con simpatia: ogni grado aggiunge 1 alla Fortuna massima.',
        maxType: 'characteristic_bonus',
        maxCharacteristic: FEL,
    },
    {
        name: 'Risoluto',
        description:
            'Quando gli altri cedono, lui stringe i denti: ogni grado aggiunge 1 alla Risolutezza massima.',
        maxType: 'characteristic_bonus',
        maxCharacteristic: WP,
    },
    {
        name: 'Riflessi da Combattimento',
        description:
            "Abituato agli agguati, reagisce per primo: ogni grado aggiunge 10 all'Iniziativa quando si determina l'ordine di combattimento.",
        maxType: 'characteristic_bonus',
        maxCharacteristic: I,
    },
    {
        name: 'Tiro Accurato',
        description:
            'Sa dove colpire per fare male: ogni grado aggiunge 1 al Danno delle armi a distanza.',
        maxType: 'characteristic_bonus',
        maxCharacteristic: AB,
    },
    {
        name: 'Piè Veloce',
        description:
            'Corre più svelto della maggior parte della gente: +1 al Movimento.',
        maxType: 'fixed',
        maxValue: 1,
    },
    // magic and faith (magic.repo.ts, lores, cults)
    {
        name: 'Magia Minore',
        description:
            'Conosce i rudimenti dei Venti magici e può memorizzare piccoli incantesimi.',
        maxType: 'fixed',
        maxValue: 1,
    },
    {
        name: 'Magia Arcana (Sapere)',
        description:
            'È stato istruito in un Sapere della magia: può memorizzarne gli incantesimi e quelli arcani.',
        maxType: 'fixed',
        maxValue: 1,
        specializations: ['Cenere', 'Rovi'],
    },
    {
        name: 'Benedizione (Sapere Divino)',
        description:
            'Il suo dio gli concede di invocare le piccole benedizioni del culto.',
        maxType: 'fixed',
        maxValue: 1,
        tests: 'Orazione',
        specializations: [GOD_MERCY, GOD_STORM],
    },
    {
        name: 'Invocazione (Sapere Divino)',
        description:
            'Può chiedere al suo dio un vero miracolo: il primo è concesso insieme al talento.',
        maxType: 'fixed',
        maxValue: 1,
        tests: 'Orazione',
        specializations: [GOD_MERCY, GOD_STORM],
    },
    // the others: applied by hand
    {
        name: 'Destino Segnato',
        description:
            'Una volta per sessione può dichiarare che un evento minore va a suo favore, se il Master è d’accordo.',
        maxType: 'special',
    },
    {
        name: 'Occhi di Gatto',
        description:
            'Vede nella penombra come fosse giorno, purché ci sia almeno un filo di luce.',
        maxType: 'fixed',
        maxValue: 1,
    },
    {
        name: 'Ostinato',
        description:
            'Una testa durissima: +10 ai test per resistere a incantesimi e influenze mentali.',
        maxType: 'fixed',
        maxValue: 1,
    },
    {
        name: 'Piccola Statura',
        description:
            'Minuto e sfuggente: è più difficile da colpire per le creature grandi.',
        maxType: 'fixed',
        maxValue: 1,
    },
    {
        name: 'Alfabetizzato',
        description: 'Sa leggere e scrivere le lingue che conosce.',
        maxType: 'fixed',
        maxValue: 1,
    },
    {
        name: 'Lingua Sciolta',
        description:
            'Le parole giuste al momento giusto: +1 Successo ai test di Persuadere riusciti.',
        maxType: 'characteristic_bonus',
        maxCharacteristic: FEL,
        tests: 'Persuadere',
    },
    {
        name: 'Colpo Pesante',
        description:
            'Mette tutto il peso nel colpo: +1 Danno con le armi da mischia per grado.',
        maxType: 'characteristic_bonus',
        maxCharacteristic: S,
        tests: 'Mischia',
    },
    {
        name: 'Mani Leste',
        description:
            'Borse e tasche non hanno segreti: +1 Successo ai test per sottrarre oggetti.',
        maxType: 'characteristic_bonus',
        maxCharacteristic: DEX,
        tests: 'Forzare Serrature',
    },
    {
        name: 'Ricco di Risorse',
        description:
            'Trova sempre un modo di cavarsela: una volta per sessione e per grado trova un oggetto comune che gli serve.',
        maxType: 'unlimited',
    },
    {
        name: 'Esperto (Terreno)',
        description:
            'Conosce bene un tipo di terreno: vi si muove senza penalità e ignora i suoi ostacoli minori.',
        maxType: 'fixed',
        maxValue: 1,
        tests: 'Orientamento',
        specializations: ['Boschi', 'Paludi', 'Montagne'],
    },
];
