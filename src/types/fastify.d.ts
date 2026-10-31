import type { HealthService } from '@/service/health.service.ts';

declare module 'fastify' {
    interface FastifyInstance {
        healthService: HealthService;
    }

    interface FastifyContextConfig {
        public?: boolean;
    }
}
