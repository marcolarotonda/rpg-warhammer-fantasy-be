import type { CharacterCreationService } from '@/service/character-creation.service.ts';
import type { HealthService } from '@/service/health.service.ts';
import type { UsersService } from '@/service/user.service.ts';

declare module 'fastify' {
    interface FastifyInstance {
        healthService: HealthService;
        usersService: UsersService;
        characterCreationService: CharacterCreationService;
    }

    interface FastifyContextConfig {
        public?: boolean;
    }
}
