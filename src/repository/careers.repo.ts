import type { Db } from '@/db/db.js';
import { careerStatus, careers, classes } from '@/db/index.js';
import { and, asc, eq } from 'drizzle-orm';

export function createCareersRepo(db: Db) {
    return {
        findAllClassesWithCareers: async () => {
            return await db.query.classes.findMany({
                columns: { id: true, name: true },
                orderBy: [asc(classes.name)],
                with: {
                    careers: {
                        columns: { id: true, name: true },
                        orderBy: [asc(careers.name)],
                    },
                },
            });
        },
        findWithCreationDetails: async (careerId: number) => {
            return await db.query.careers.findFirst({
                where: eq(careers.id, careerId),
                with: {
                    class: true,
                    status: { with: { tier: true } },
                    characteristics: { with: { characteristic: true } },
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
                        with: { specialization: { with: { talent: true } } },
                    },
                },
            });
        },
        findStatus: async (careerId: number, level: number) => {
            return await db.query.careerStatus.findFirst({
                columns: { tierId: true, standing: true },
                where: and(
                    eq(careerStatus.careerId, careerId),
                    eq(careerStatus.level, level),
                ),
            });
        },
    };
}

export type CareersRepo = ReturnType<typeof createCareersRepo>;
export type ClassWithCareers = Awaited<
    ReturnType<CareersRepo['findAllClassesWithCareers']>
>[number];
export type CareerWithCreationDetails = NonNullable<
    Awaited<ReturnType<CareersRepo['findWithCreationDetails']>>
>;
