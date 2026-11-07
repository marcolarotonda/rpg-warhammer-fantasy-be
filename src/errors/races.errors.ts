import { AppError } from './app.errors.js';

export class RaceNotFoundError extends AppError {
    constructor(raceId: number) {
        super(`race ${raceId} not found`, 404);
        this.name = 'RaceNotFoundError';
    }
}
