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

/** Basic abilities in their generic form are always on the sheet. */
export class AbilityNotRemovableError extends AppError {
    constructor(specializationId: number) {
        super(
            `ability specialization ${specializationId} is a basic ability, it cannot be removed`,
            400,
        );
        this.name = 'AbilityNotRemovableError';
    }
}

/** Advances in a grouped ability go to one of its specializations. */
export class AbilityGroupGenericError extends AppError {
    constructor(specializationId: number) {
        super(
            `ability specialization ${specializationId} is the generic row of a grouped ability, its advances go to a specialization`,
            400,
        );
        this.name = 'AbilityGroupGenericError';
    }
}

export class AbilityNotOwnedError extends AppError {
    constructor(specializationId: number) {
        super(
            `the character does not have ability specialization ${specializationId}`,
            404,
        );
        this.name = 'AbilityNotOwnedError';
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

export class TalentSpecializationNotFoundError extends AppError {
    constructor(specializationId: number) {
        super(`talent specialization ${specializationId} not found`, 404);
        this.name = 'TalentSpecializationNotFoundError';
    }
}

/** A grouped talent is taken with a specialization, never in its generic form. */
export class TalentNotAddableError extends AppError {
    constructor(specializationId: number) {
        super(
            `talent specialization ${specializationId} is the generic row of a grouped talent, it cannot be added`,
            400,
        );
        this.name = 'TalentNotAddableError';
    }
}

export class TalentNotOwnedError extends AppError {
    constructor(specializationId: number) {
        super(
            `the character does not have talent specialization ${specializationId}`,
            404,
        );
        this.name = 'TalentNotOwnedError';
    }
}

export class TalentAlreadyOwnedError extends AppError {
    constructor(specializationId: number) {
        super(
            `the character already has talent specialization ${specializationId}`,
            409,
        );
        this.name = 'TalentAlreadyOwnedError';
    }
}

export class CharacteristicNotFoundError extends AppError {
    constructor(characteristicId: number) {
        super(`the character has no characteristic ${characteristicId}`, 404);
        this.name = 'CharacteristicNotFoundError';
    }
}

/**
 * The request has nothing to update: Fastify strips the unknown fields of a
 * body only after checking it is not empty, so they can leave it empty.
 */
export class NothingToUpdateError extends AppError {
    constructor() {
        super('nothing to update', 400);
        this.name = 'NothingToUpdateError';
    }
}

/** The initiative needs every active character's Initiative and Agility. */
export class InitiativeCharacteristicMissingError extends AppError {
    constructor(characterName: string, characteristic: string) {
        super(
            `character ${characterName} has no characteristic ${characteristic}`,
            404,
        );
        this.name = 'InitiativeCharacteristicMissingError';
    }
}

export class ItemNotFoundError extends AppError {
    constructor(itemId: number) {
        super(`the character does not have item ${itemId}`, 404);
        this.name = 'ItemNotFoundError';
    }
}

/** Item names are unique per character, ignoring case. */
export class ItemNameTakenError extends AppError {
    constructor(name: string) {
        super(`the character already has an item named ${name}`, 409);
        this.name = 'ItemNameTakenError';
    }
}
