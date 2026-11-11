import { AppError } from './app.errors.js';

/** A weapon of the catalogue. */
export class WeaponNotFoundError extends AppError {
    constructor(weaponId: number) {
        super(`weapon ${weaponId} not found`, 404);
        this.name = 'WeaponNotFoundError';
    }
}

export class CharacterWeaponNotFoundError extends AppError {
    constructor(characterWeaponId: number) {
        super(`the character does not have weapon ${characterWeaponId}`, 404);
        this.name = 'CharacterWeaponNotFoundError';
    }
}

/** The weapon breaks a rule the schema cannot express (reach/range, qualities, grades). */
export class InvalidWeaponError extends AppError {
    constructor(reason: string) {
        super(`invalid weapon: ${reason}`, 400);
        this.name = 'InvalidWeaponError';
    }
}

/** A piece of armour of the catalogue. */
export class ArmourNotFoundError extends AppError {
    constructor(armourId: number) {
        super(`armour ${armourId} not found`, 404);
        this.name = 'ArmourNotFoundError';
    }
}

export class CharacterArmourNotFoundError extends AppError {
    constructor(characterArmourId: number) {
        super(`the character does not have armour ${characterArmourId}`, 404);
        this.name = 'CharacterArmourNotFoundError';
    }
}

/** The armour breaks a rule the schema cannot express (locations, qualities, grades). */
export class InvalidArmourError extends AppError {
    constructor(reason: string) {
        super(`invalid armour: ${reason}`, 400);
        this.name = 'InvalidArmourError';
    }
}
