import { AppError } from './app.errors.js';

export class ServiceUnavailableError extends AppError {
    constructor(dependency: string) {
        super(`${dependency} unavailable`, 503);
        this.name = 'ServiceUnavailableError';
    }
}
