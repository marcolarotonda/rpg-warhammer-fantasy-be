import type { ArmourService } from '@/service/armour.service.ts';
import type { CharacterCreationService } from '@/service/character-creation.service.ts';
import type { CharactersService } from '@/service/characters.service.ts';
import type { FaithService } from '@/service/faith.service.ts';
import type { HealthService } from '@/service/health.service.ts';
import type { InitiativeEventsService } from '@/service/initiative-events.service.ts';
import type { InitiativeService } from '@/service/initiative.service.ts';
import type { MagicService } from '@/service/magic.service.ts';
import type { UsersService } from '@/service/user.service.ts';
import type { WeaponsService } from '@/service/weapons.service.ts';

declare module 'fastify' {
    interface FastifyInstance {
        healthService: HealthService;
        usersService: UsersService;
        characterCreationService: CharacterCreationService;
        charactersService: CharactersService;
        initiativeService: InitiativeService;
        initiativeEventsService: InitiativeEventsService;
        weaponsService: WeaponsService;
        armourService: ArmourService;
        faithService: FaithService;
        magicService: MagicService;
    }

    interface FastifyContextConfig {
        public?: boolean;
    }
}
