import { ServiceUnavailableError } from '@/errors/health.errors.js';
import type { HealthRepo } from '@/repository/health.repo.js';

export type HealthStatus = {
    status: 'ok';
};

const DEFAULT_DB_TIMEOUT_MS = 2000;

export function createHealthService(
    healthRepo: HealthRepo,
    dbTimeoutMs: number = DEFAULT_DB_TIMEOUT_MS,
) {
    return {
        live: (): HealthStatus => {
            return { status: 'ok' };
        },
        ready: async (): Promise<HealthStatus> => {
            try {
                await withTimeout(healthRepo.ping(), dbTimeoutMs);
            } catch {
                throw new ServiceUnavailableError('database');
            }
            return { status: 'ok' };
        },
    };
}

async function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
    let timer: NodeJS.Timeout | undefined;
    const timeout = new Promise<never>((_resolve, reject) => {
        timer = setTimeout(
            () => reject(new Error(`timeout after ${ms}ms`)),
            ms,
        );
    });
    try {
        return await Promise.race([promise, timeout]);
    } finally {
        clearTimeout(timer);
    }
}

export type HealthService = ReturnType<typeof createHealthService>;
