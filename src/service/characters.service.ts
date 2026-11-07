import {
    ActiveCharacterExistsError,
    CharacterNameTakenError,
    InvalidCharacterCreationError,
} from '@/errors/characters.errors.js';
import { UserNotFoundError } from '@/errors/users.errors.js';
import type { CareersRepo } from '@/repository/careers.repo.js';
import type {
    CharactersRepo,
    NewCharacter,
} from '@/repository/characters.repo.js';
import type { UsersRepo } from '@/repository/users.repo.js';

import type {
    CharacterCreationService,
    RaceCreationOption,
} from './character-creation.service.js';

/** Characteristics used by the wounds formula, by name. */
const STRENGTH = 'Forza';
const TOUGHNESS = 'Resistenza';
const WILLPOWER = 'Volontà';

export type CreateCharacterInput = {
    name: string;
    raceId: number;
    careerId: number;
};

/**
 * The creation only sets what follows from race and career. Advances,
 * abilities and talents are added later, from the character sheet.
 */
export function createCharactersService(
    usersRepo: UsersRepo,
    charactersRepo: CharactersRepo,
    careersRepo: CareersRepo,
    characterCreationService: CharacterCreationService,
) {
    return {
        createCharacter: async (
            userId: string,
            input: CreateCharacterInput,
        ): Promise<void> => {
            const user = await usersRepo.findByUserId(userId);
            if (!user) {
                throw new UserNotFoundError(userId);
            }
            if (await charactersRepo.hasActiveCharacter(user.id)) {
                throw new ActiveCharacterExistsError(userId);
            }
            const name = input.name.trim();
            if (name === '') {
                throw new InvalidCharacterCreationError('name is empty');
            }
            if (await charactersRepo.nameExists(user.id, name)) {
                throw new CharacterNameTakenError(name);
            }

            const race = await characterCreationService.getRace(input.raceId);
            const career = await characterCreationService.getCareer(
                input.careerId,
            );
            const status = await careersRepo.findStatus(career.id, 1);
            if (!status) {
                throw new InvalidCharacterCreationError(
                    `career ${career.id} has no first level`,
                );
            }

            const characteristics = baseCharacteristics(race);
            const wounds = computeWounds(race, characteristics);

            await charactersRepo.create({
                character: {
                    userId: user.id,
                    name,
                    raceId: race.id,
                    movement: race.movement,
                    healthCurrent: wounds,
                    healthMax: wounds,
                    fateCurrent: race.fate,
                    fateMax: race.fate,
                    fortune: race.fate,
                    resilienceCurrent: race.resilience,
                    resilienceMax: race.resilience,
                    resolve: race.resilience,
                    // a separate value, not added to fate or resilience
                    extraPoints: race.extraPoints,
                    tierId: status.tierId,
                    standing: status.standing,
                },
                characteristics,
                career: { careerId: career.id, level: 1 },
            });
        },
    };
}

/** Each characteristic starts at the fixed race value, without rolls. */
function baseCharacteristics(
    race: RaceCreationOption,
): NewCharacter['characteristics'] {
    return race.characteristics.map((c) => ({
        characteristicId: c.id,
        value: c.modifier,
        advancement: 0,
    }));
}

/** Wounds = SB + 2×TB + WPB; races without strength skip SB. */
function computeWounds(
    race: RaceCreationOption,
    characteristics: NewCharacter['characteristics'],
): number {
    const bonus = (name: string) => {
        const id = race.characteristics.find((c) => c.name === name)?.id;
        const value = characteristics.find((c) => c.characteristicId === id);
        if (!value) {
            throw new Error(`characteristic ${name} not found`);
        }
        return Math.floor((value.value + value.advancement) / 10);
    };
    const strength = race.woundsUseStrength ? bonus(STRENGTH) : 0;
    return strength + 2 * bonus(TOUGHNESS) + bonus(WILLPOWER);
}

export type CharactersService = ReturnType<typeof createCharactersService>;
