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

export class AbilitySpecializationNotFoundError extends AppError {
    constructor(specializationId: number) {
        super(`ability specialization ${specializationId} not found`, 404);
        this.name = 'AbilitySpecializationNotFoundError';
    }
}

/** Basic abilities in their generic form are always on the sheet. */
export class AbilityNotAddableError extends AppError {
    constructor(specializationId: number) {
        super(
            `ability specialization ${specializationId} is a basic ability, it cannot be added`,
            400,
        );
        this.name = 'AbilityNotAddableError';
    }
}

export class AbilityAlreadyOwnedError extends AppError {
    constructor(specializationId: number) {
        super(
            `the character already has ability specialization ${specializationId}`,
            409,
        );
        this.name = 'AbilityAlreadyOwnedError';
    }
}

export class CharacteristicNotFoundError extends AppError {
    constructor(characteristicId: number) {
        super(`the character has no characteristic ${characteristicId}`, 404);
        this.name = 'CharacteristicNotFoundError';
    }
}

/** The change would take the current value (initial + advances) out of range. */
export class InvalidCharacteristicError extends AppError {
    constructor(reason: string) {
        super(`invalid characteristic: ${reason}`, 400);
        this.name = 'InvalidCharacteristicError';
    }
}
