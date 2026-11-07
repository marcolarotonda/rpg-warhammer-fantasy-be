import type { Db } from '@/db/db.js';
import { races } from '@/db/schema/races.schema.js';
import { asc, eq } from 'drizzle-orm';

const talentSpecializationWith = {
    with: { talent: true },
} as const;

const raceCreationDetailsWith = {
    characteristics: {
        with: { characteristic: true },
    },
    abilities: {
        with: {
            specialization: {
                with: {
                    ability: {
                        with: { characteristic: true },
                    },
                },
            },
        },
    },
    talents: {
        with: { specialization: talentSpecializationWith },
    },
    talentGroups: {
        with: {
            options: {
                with: {
                    specialization: talentSpecializationWith,
                },
            },
        },
    },
    randomTalents: true,
} as const;

export function createRaceRepo(db: Db) {
    return {
        findAllWithCreationDetails: async () => {
            return db.query.races.findMany({
                orderBy: [asc(races.id)],
                with: raceCreationDetailsWith,
            });
        },
        findWithCreationDetails: async (raceId: number) => {
            return db.query.races.findFirst({
                where: eq(races.id, raceId),
                with: raceCreationDetailsWith,
            });
        },
    };
}

export type RaceRepo = ReturnType<typeof createRaceRepo>;
export type RaceWithCreationDetails = Awaited<
    ReturnType<RaceRepo['findAllWithCreationDetails']>
>[number];
