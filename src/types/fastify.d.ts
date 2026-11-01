import type { HealthService } from '@/service/health.service.ts';
import type { UsersService } from '@/service/user.service.ts';

declare module 'fastify' {
    interface FastifyInstance {
        healthService: HealthService;
        usersService: UsersService;
    }

    interface FastifyContextConfig {
        public?: boolean;
    }
}
