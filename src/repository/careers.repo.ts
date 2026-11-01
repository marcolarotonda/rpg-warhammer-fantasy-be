import type { Db } from '@/db/db.js';
import { careers, classes } from '@/db/index.js';
import { asc, eq } from 'drizzle-orm';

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
    };
}

export type CareersRepo = ReturnType<typeof createCareersRepo>;
export type ClassWithCareers = Awaited<
    ReturnType<CareersRepo['findAllClassesWithCareers']>
>[number];
export type CareerWithCreationDetails = NonNullable<
    Awaited<ReturnType<CareersRepo['findWithCreationDetails']>>
>;
