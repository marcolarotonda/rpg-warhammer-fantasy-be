import { AppError } from './app.errors.js';

export class CareerNotFoundError extends AppError {
    constructor(careerId: number) {
        super(`career ${careerId} not found`, 404);
        this.name = 'CareerNotFoundError';
    }
}

export class CareerLevelNotFoundError extends AppError {
    constructor(careerId: number, level: number) {
        super(`career ${careerId} has no level ${level}`, 404);
        this.name = 'CareerLevelNotFoundError';
    }
}

export class CareerNotTakenError extends AppError {
    constructor(careerId: number) {
        super(`the character never took career ${careerId}`, 404);
        this.name = 'CareerNotTakenError';
    }
}

export class OnlyCareerNotRemovableError extends AppError {
    constructor(careerId: number) {
        super(
            `career ${careerId} is the only career of the character: it cannot be removed`,
            409,
        );
        this.name = 'OnlyCareerNotRemovableError';
    }
}
