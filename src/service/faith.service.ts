import {
    CharacterMiracleNotFoundError,
    InvocationMissingError,
    MiracleAlreadyOwnedError,
    MiracleNotFoundError,
    MiracleOfAnotherCultError,
} from '@/errors/faith.errors.js';
import type { CharacterMiraclesRepo } from '@/repository/character-miracles.repo.js';
import type { CharactersRepo } from '@/repository/characters.repo.js';
import type { FaithRepo } from '@/repository/faith.repo.js';
import type { UsersRepo } from '@/repository/users.repo.js';

import { findActiveCharacterId } from './active-character.js';
import type { NamedRef } from './character-creation.service.js';

/** A blessing or a miracle: they share the format of the manual. */
export type Prayer = {
    id: number;
    name: string;
    /** text: often a formula, e.g. "Socialità metri" */
    range: string;
    targets: string;
    duration: string;
    description: string;
};

/**
 * What the talents Benedizione and Invocazione give. Each comes with the cult
 * of its own specialization: normally the same god for both.
 */
export type Faith = {
    /** null without Benedizione; else all the blessings of its cult */
    blessing: { cult: NamedRef; blessings: Prayer[] } | null;
    /** null without Invocazione; else the miracles picked of its cult */
    invocation: { cult: NamedRef; miracles: Prayer[] } | null;
};

/** A miracle the character can add, with what it costs: shown, never spent. */
export type AvailableMiracle = Prayer & {
    /** 100 XP for each miracle already known: the first, given by the talent, is free */
    cost: number;
};

const MIRACLE_COST = 100;

type CultRow = {
    id: number;
    name: string;
    blessingSpecializationId: number;
    invocationSpecializationId: number;
};

const toPrayer = ({
    id,
    name,
    range,
    targets,
    duration,
    description,
}: Prayer): Prayer => ({ id, name, range, targets, duration, description });

export function createFaithService(
    usersRepo: UsersRepo,
    charactersRepo: CharactersRepo,
    faithRepo: FaithRepo,
    characterMiraclesRepo: CharacterMiraclesRepo,
) {
    const activeCharacterId = (userId: string) =>
        findActiveCharacterId(usersRepo, charactersRepo, userId);

    /**
     * The cults of the character's Benedizione and Invocazione. The rules allow
     * one god per talent: should a character have more, the first by name wins.
     */
    const findCults = async (specializationIds: number[]) => {
        const cults: CultRow[] =
            await faithRepo.findCultsBySpecializations(specializationIds);
        const owns = (id: number) => specializationIds.includes(id);
        return {
            blessing: cults.find((c) => owns(c.blessingSpecializationId)),
            invocation: cults.find((c) => owns(c.invocationSpecializationId)),
        };
    };

    /** The miracles of the cult the character picked. */
    const findOwnedMiracles = async (characterId: number, cultId: number) => {
        const owned = new Set(
            await characterMiraclesRepo.findMiracleIds(characterId),
        );
        const miracles = await faithRepo.findMiracles(cultId);
        return miracles.filter((m) => owned.has(m.id));
    };

    /** The cult of the active character's Invocazione, or the 400 the routes expect. */
    const findInvocationCult = async (characterId: number) => {
        const { invocation } = await findCults(
            await charactersRepo.findTalentSpecializationIds(characterId),
        );
        if (!invocation) {
            throw new InvocationMissingError();
        }
        return invocation;
    };

    return {
        /**
         * The faith section of the sheet, from the talents the character owns:
         * null when it has neither Benedizione nor Invocazione. Miracles picked
         * stay stored when the talent is lost and show again once it is back.
         */
        findForCharacter: async (
            characterId: number,
            specializationIds: number[],
        ): Promise<Faith | null> => {
            const cults = await findCults(specializationIds);
            if (!cults.blessing && !cults.invocation) return null;
            return {
                blessing: cults.blessing
                    ? {
                          cult: {
                              id: cults.blessing.id,
                              name: cults.blessing.name,
                          },
                          blessings: (
                              await faithRepo.findBlessings(cults.blessing.id)
                          ).map(toPrayer),
                      }
                    : null,
                invocation: cults.invocation
                    ? {
                          cult: {
                              id: cults.invocation.id,
                              name: cults.invocation.name,
                          },
                          miracles: (
                              await findOwnedMiracles(
                                  characterId,
                                  cults.invocation.id,
                              )
                          ).map(toPrayer),
                      }
                    : null,
            };
        },
        /** The miracles of the character's cult it has not picked yet. */
        findAvailableMiracles: async (
            userId: string,
        ): Promise<AvailableMiracle[]> => {
            const characterId = await activeCharacterId(userId);
            const cult = await findInvocationCult(characterId);
            const owned = new Set(
                await characterMiraclesRepo.findMiracleIds(characterId),
            );
            const miracles = await faithRepo.findMiracles(cult.id);
            const known = miracles.filter((m) => owned.has(m.id)).length;
            return miracles
                .filter((m) => !owned.has(m.id))
                .map((m) => ({ ...toPrayer(m), cost: known * MIRACLE_COST }));
        },
        /** Experience is not spent: the player, or the master, does it. */
        addMiracle: async (
            userId: string,
            miracleId: number,
        ): Promise<void> => {
            const characterId = await activeCharacterId(userId);
            const miracle = await faithRepo.findMiracle(miracleId);
            if (!miracle) {
                throw new MiracleNotFoundError(miracleId);
            }
            const cult = await findInvocationCult(characterId);
            if (miracle.cultId !== cult.id) {
                throw new MiracleOfAnotherCultError(miracleId);
            }
            const owned =
                await characterMiraclesRepo.findMiracleIds(characterId);
            if (owned.includes(miracleId)) {
                throw new MiracleAlreadyOwnedError(miracleId);
            }
            await characterMiraclesRepo.add(characterId, miracleId);
        },
        removeMiracle: async (
            userId: string,
            miracleId: number,
        ): Promise<void> => {
            const characterId = await activeCharacterId(userId);
            const owned =
                await characterMiraclesRepo.findMiracleIds(characterId);
            if (!owned.includes(miracleId)) {
                throw new CharacterMiracleNotFoundError(miracleId);
            }
            await characterMiraclesRepo.remove(characterId, miracleId);
        },
    };
}

export type FaithService = ReturnType<typeof createFaithService>;
