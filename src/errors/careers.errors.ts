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
