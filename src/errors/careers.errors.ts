import { AppError } from './app.errors.js';

export class CareerNotFoundError extends AppError {
    constructor(careerId: number) {
        super(`career ${careerId} not found`, 404);
        this.name = 'CareerNotFoundError';
    }
}
