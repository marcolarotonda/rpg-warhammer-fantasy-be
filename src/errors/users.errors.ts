import { AppError } from './app.errors.js';

export class UserAlreadyRegisteredError extends AppError {
    constructor(userId: string) {
        super(`user ${userId} already registered`, 409);
        this.name = 'UserAlreadyRegisteredError';
    }
}

export class UserNotFoundError extends AppError {
    constructor(userId: string) {
        super(`user ${userId} not found`, 404);
        this.name = 'UserNotFoundError';
    }
}

export class UserInsertError extends AppError {
    constructor(userId: string) {
        super(`error while inserting user ${userId}`, 500);
        this.name = 'UserInsertError';
    }
}
