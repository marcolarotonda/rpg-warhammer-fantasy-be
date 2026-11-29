import { AppError } from './app.errors.js';

/** A spell of the catalogue. */
export class SpellNotFoundError extends AppError {
    constructor(spellId: number) {
        super(`spell ${spellId} not found`, 404);
        this.name = 'SpellNotFoundError';
    }
}

/** A spell the talents of the character do not give access to. */
export class SpellNotAccessibleError extends AppError {
    constructor(spellId: number) {
        super(
            `the character's talents give no access to spell ${spellId}`,
            400,
        );
        this.name = 'SpellNotAccessibleError';
    }
}

export class SpellAlreadyKnownError extends AppError {
    constructor(spellId: number) {
        super(`the character already knows spell ${spellId}`, 409);
        this.name = 'SpellAlreadyKnownError';
    }
}

export class CharacterSpellNotFoundError extends AppError {
    constructor(spellId: number) {
        super(`the character does not know spell ${spellId}`, 404);
        this.name = 'CharacterSpellNotFoundError';
    }
}
