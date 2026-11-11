import type { ItemQualityKind, ItemQualityScope } from '@/db/index.js';

/** A Quality or Flaw as shown on a weapon or an armour, with its grade and the manual's text. */
export type ItemQuality = {
    /** item_qualities.id */
    id: number;
    name: string;
    kind: ItemQualityKind;
    graded: boolean;
    grade: number | null;
    description: string;
};

/** A Quality or Flaw that can be put on a weapon or an armour. */
export type QualityOption = {
    id: number;
    name: string;
    kind: ItemQualityKind;
    graded: boolean;
    appliesTo: ItemQualityScope;
    description: string;
};

export type QualityInput = { qualityId: number; grade?: number | null };
export type QualityValue = { qualityId: number; grade: number | null };

type QualityRow = {
    id: number;
    name: string;
    kind: ItemQualityKind;
    graded: boolean;
    appliesTo: ItemQualityScope;
    description: string;
};

export function toItemQuality(row: {
    grade: number | null;
    quality: Omit<QualityRow, 'appliesTo'>;
}): ItemQuality {
    const { id, name, kind, graded, description } = row.quality;
    return { id, name, kind, graded, grade: row.grade, description };
}

export function toQualityOption(row: QualityRow): QualityOption {
    const { id, name, kind, graded, appliesTo, description } = row;
    return { id, name, kind, graded, appliesTo, description };
}

/**
 * Each quality must exist and fit the item (its own scope or any item), once only; graded
 * ones need a grade of at least 1, the others none. `rows` are the qualities found for the
 * given ids; `invalid` builds the error of the item.
 */
export function validateQualities(
    input: QualityInput[],
    rows: QualityRow[],
    scope: Exclude<ItemQualityScope, 'any'>,
    invalid: (reason: string) => Error,
): QualityValue[] {
    const ids = input.map((q) => q.qualityId);
    if (new Set(ids).size !== ids.length) {
        throw invalid('a quality is repeated');
    }
    return input.map(({ qualityId, grade }) => {
        const quality = rows.find((r) => r.id === qualityId);
        if (
            !quality ||
            (quality.appliesTo !== scope && quality.appliesTo !== 'any')
        ) {
            throw invalid(`quality ${qualityId} does not exist for this item`);
        }
        if (quality.graded) {
            if (grade === undefined || grade === null || grade < 1) {
                throw invalid(`${quality.name} needs a grade of at least 1`);
            }
            return { qualityId, grade };
        }
        if (grade !== undefined && grade !== null) {
            throw invalid(`${quality.name} has no grade`);
        }
        return { qualityId, grade: null };
    });
}
