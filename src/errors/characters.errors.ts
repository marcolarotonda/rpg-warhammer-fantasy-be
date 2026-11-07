import { AppError } from './app.errors.js';

export class ActiveCharacterExistsError extends AppError {
    constructor(userId: string) {
        super(`user ${userId} already has an active character`, 409);
        this.name = 'ActiveCharacterExistsError';
    }
}

export class ActiveCharacterNotFoundError extends AppError {
    constructor(userId: string) {
        super(`not found active character for user ${userId}`, 404);
        this.name = 'ActiveCharacterNotFoundError';
    }
}

export class CharacterNameTakenError extends AppError {
    constructor(name: string) {
        super(`a character named ${name} already exists`, 409);
        this.name = 'CharacterNameTakenError';
    }
}

/** The character cannot be created from the given input or data. */
export class InvalidCharacterCreationError extends AppError {
    constructor(reason: string) {
        super(`invalid character creation: ${reason}`, 400);
        this.name = 'InvalidCharacterCreationError';
    }
}
