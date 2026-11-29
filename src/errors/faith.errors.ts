import { AppError } from './app.errors.js';

/** A miracle of the catalogue. */
export class MiracleNotFoundError extends AppError {
    constructor(miracleId: number) {
        super(`miracle ${miracleId} not found`, 404);
        this.name = 'MiracleNotFoundError';
    }
}

/** Miracles come with the talent Invocazione: without it there are none to pick. */
export class InvocationMissingError extends AppError {
    constructor() {
        super('the character does not have the talent Invocazione', 400);
        this.name = 'InvocationMissingError';
    }
}

/** A miracle of a cult other than the one of the character's Invocazione. */
export class MiracleOfAnotherCultError extends AppError {
    constructor(miracleId: number) {
        super(`miracle ${miracleId} is not of the character's cult`, 400);
        this.name = 'MiracleOfAnotherCultError';
    }
}

export class MiracleAlreadyOwnedError extends AppError {
    constructor(miracleId: number) {
        super(`the character already has miracle ${miracleId}`, 409);
        this.name = 'MiracleAlreadyOwnedError';
    }
}

export class CharacterMiracleNotFoundError extends AppError {
    constructor(miracleId: number) {
        super(`the character does not have miracle ${miracleId}`, 404);
        this.name = 'CharacterMiracleNotFoundError';
    }
}
