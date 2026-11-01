import type { Db } from '@/db/db.js';
import { careers } from '@/db/index.js';
import { eq } from 'drizzle-orm';

export function createCareersRepo(db: Db) {
    return {
        findAllClassesWithCareers: async () => {
            return await db.query.classes.findMany({
                columns: { id: true, name: true },
                with: {
                    careers: {
                        columns: { id: true, name: true },
                        orderBy: (careers, { asc }) => [asc(careers.name)],
                    },
                },
                orderBy: (classes, { asc }) => [asc(classes.name)],
            });
        },
        findCareerById: async (careerId: number) => {
            return await db.query.careers.findFirst({
                columns: { id: true, name: true },
                where: eq(careers.id, careerId),
                with: {
                    class: { columns: { id: true, name: true } },
                    status: {
                        columns: { level: true, name: true, standing: true },
                        with: { tier: { columns: { name: true } } },
                    },
                    characteristics: {
                        columns: { level: true },
                        with: {
                            characteristic: {
                                columns: { id: true, name: true, order: true },
                            },
                        },
                    },
                    abilities: {
                        columns: { level: true, choiceGroup: true },
                        with: {
                            specialization: {
                                columns: { id: true, name: true },
                                with: {
                                    ability: {
                                        columns: { name: true, group: true },
                                    },
                                },
                            },
                        },
                    },
                    talents: {
                        columns: { level: true, choiceGroup: true },
                        with: {
                            specialization: {
                                columns: { id: true, name: true },
                                with: {
                                    talent: {
                                        columns: { name: true, group: true },
                                    },
                                },
                            },
                        },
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
export type CareerRow = NonNullable<
    Awaited<ReturnType<CareersRepo['findCareerById']>>
>;
