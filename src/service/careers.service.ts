import { CareerNotFoundError } from '@/errors/careers.errors.js';
import type {
    CareerRow,
    CareersRepo,
    ClassWithCareers,
} from '@/repository/careers.repo.js';

export type CareerItem = {
    id: number;
    name: string;
    specialization: string | null;
    anySpecialization: boolean;
    choiceGroup: number | null;
};

export type CareerLevel = {
    level: number;
    name: string;
    status: { tier: string; standing: number };
    characteristics: { id: number; name: string }[];
    abilities: CareerItem[];
    talents: CareerItem[];
};

export type CareerDetail = {
    id: number;
    name: string;
    class: { id: number; name: string };
    levels: CareerLevel[];
};

export function createCareersService(careersRepo: CareersRepo) {
    return {
        getClasses: async (): Promise<ClassWithCareers[]> => {
            return await careersRepo.findAllClassesWithCareers();
        },
        getCareer: async (careerId: number): Promise<CareerDetail> => {
            const career = await careersRepo.findCareerById(careerId);
            if (!career) {
                throw new CareerNotFoundError(careerId);
            }
            return toCareerDetail(career);
        },
    };
}

function toCareerDetail(career: CareerRow): CareerDetail {
    const levels = [...career.status]
        .sort((a, b) => a.level - b.level)
        .map((status) => ({
            level: status.level,
            name: status.name,
            status: { tier: status.tier.name, standing: status.standing },
            characteristics: career.characteristics
                .filter((c) => c.level === status.level)
                .sort((a, b) => a.characteristic.order - b.characteristic.order)
                .map(({ characteristic: { id, name } }) => ({ id, name })),
            abilities: career.abilities
                .filter((a) => a.level === status.level)
                .map((a) =>
                    toCareerItem(
                        a.specialization.id,
                        a.specialization.ability,
                        a.specialization.name,
                        a.choiceGroup,
                    ),
                )
                .sort(byNameAndSpecialization),
            talents: career.talents
                .filter((t) => t.level === status.level)
                .map((t) =>
                    toCareerItem(
                        t.specialization.id,
                        t.specialization.talent,
                        t.specialization.name,
                        t.choiceGroup,
                    ),
                )
                .sort(byNameAndSpecialization),
        }));

    return {
        id: career.id,
        name: career.name,
        class: career.class,
        levels,
    };
}

function toCareerItem(
    specializationId: number,
    parent: { name: string; group: boolean },
    specialization: string | null,
    choiceGroup: number | null,
): CareerItem {
    return {
        id: specializationId,
        name: parent.name,
        specialization,
        // a group ability/talent without specialization means "any specialization"
        anySpecialization: parent.group && specialization === null,
        choiceGroup,
    };
}

function byNameAndSpecialization(a: CareerItem, b: CareerItem): number {
    return (
        a.name.localeCompare(b.name) ||
        (a.specialization ?? '').localeCompare(b.specialization ?? '')
    );
}

export type CareersService = ReturnType<typeof createCareersService>;
