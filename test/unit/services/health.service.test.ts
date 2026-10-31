import { ServiceUnavailableError } from '@/errors/health.errors.js';
import { createHealthService } from '@/service/health.service.js';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const DB_TIMEOUT_MS = 100;

const mockHealthRepo = {
    ping: vi.fn(),
};

const healthService = createHealthService(mockHealthRepo, DB_TIMEOUT_MS);

beforeEach(async () => {
    vi.clearAllMocks();
});

afterEach(() => {
    vi.useRealTimers();
});

describe('live', () => {
    it('should return ok without pinging the database', () => {
        expect(healthService.live()).toEqual({ status: 'ok' });
        expect(mockHealthRepo.ping).not.toHaveBeenCalled();
    });
});

describe('ready', () => {
    it('should return ok when database is reachable', async () => {
        mockHealthRepo.ping.mockResolvedValue(undefined);
        await expect(healthService.ready()).resolves.toEqual({
            status: 'ok',
        });
        expect(mockHealthRepo.ping).toHaveBeenCalledOnce();
    });
    it('should throw ServiceUnavailableError when database is unreachable', async () => {
        mockHealthRepo.ping.mockRejectedValue(new Error('connection refused'));
        await expect(healthService.ready()).rejects.toThrow(
            ServiceUnavailableError,
        );
    });
    it('should throw ServiceUnavailableError when database does not answer in time', async () => {
        vi.useFakeTimers();
        mockHealthRepo.ping.mockReturnValue(new Promise(() => {}));
        const result = healthService.ready();
        const assertion = expect(result).rejects.toThrow(
            ServiceUnavailableError,
        );
        await vi.advanceTimersByTimeAsync(DB_TIMEOUT_MS);
        await assertion;
    });
    it('should not fail when database answers just before the timeout', async () => {
        vi.useFakeTimers();
        mockHealthRepo.ping.mockReturnValue(
            new Promise((resolve) => setTimeout(resolve, DB_TIMEOUT_MS - 1)),
        );
        const result = healthService.ready();
        await vi.advanceTimersByTimeAsync(DB_TIMEOUT_MS - 1);
        await expect(result).resolves.toEqual({ status: 'ok' });
    });
});
