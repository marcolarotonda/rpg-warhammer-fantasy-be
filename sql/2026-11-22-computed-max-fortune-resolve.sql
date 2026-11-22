-- The max fortune and the max resolve are no longer stored: the backend
-- computes them (see src/service/pools.ts):
--   max fortune = fate + advances of Fortunato
--   max resolve = resilience + advances of Risoluto
--
-- Before dropping the columns, the current values follow the move from the
-- stored max to the computed one, with the rule the backend uses:
--   - a gain of the max is added to the current value;
--   - a loss only caps it to the new max.
--
-- Needs 2026-11-22-single-fate-resilience.sql (columns fate, resilience).
-- Run once on the warhammer database:
--   psql -v ON_ERROR_STOP=1 -d warhammer -f <this file>

BEGIN;

WITH talent_advances AS (
    SELECT
        ct.character_id,
        SUM(ct.advancement) FILTER (WHERE t.name = 'Fortunato') AS luck,
        SUM(ct.advancement) FILTER (WHERE t.name = 'Risoluto') AS strong_minded
    FROM character_talent ct
    JOIN talent_specializations ts ON ts.id = ct.specialization_id
    JOIN talents t ON t.id = ts.talent_id
    GROUP BY ct.character_id
),
computed AS (
    SELECT
        c.id,
        c.fortune_current,
        c.fortune_max,
        c.fate + COALESCE(a.luck, 0) AS new_fortune_max,
        c.resolve_current,
        c.resolve_max,
        c.resilience + COALESCE(a.strong_minded, 0) AS new_resolve_max
    FROM characters c
    LEFT JOIN talent_advances a ON a.character_id = c.id
)
UPDATE characters c
SET
    fortune_current = LEAST(
        computed.fortune_current
            + GREATEST(computed.new_fortune_max - computed.fortune_max, 0),
        computed.new_fortune_max
    ),
    resolve_current = LEAST(
        computed.resolve_current
            + GREATEST(computed.new_resolve_max - computed.resolve_max, 0),
        computed.new_resolve_max
    )
FROM computed
WHERE c.id = computed.id;

ALTER TABLE characters DROP COLUMN fortune_max;
ALTER TABLE characters DROP COLUMN resolve_max;

COMMIT;
