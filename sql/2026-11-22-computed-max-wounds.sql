-- The max wounds are no longer stored: the backend computes them from the
-- characteristics and the talents (see src/service/wounds.ts).
--
-- Before dropping health_max, the current wounds follow the move from the
-- stored max to the computed one, with the same rule the backend uses:
--   - a gain of the max is added to the current wounds;
--   - a loss only caps them to the new max.
--
-- Run once on the warhammer database: psql -d warhammer -f <this file>

BEGIN;

WITH bonuses AS (
    SELECT
        cc.character_id,
        MAX((cc.value + cc.advancement) / 10) FILTER (WHERE ch.name = 'Forza') AS sb,
        MAX((cc.value + cc.advancement) / 10) FILTER (WHERE ch.name = 'Resistenza') AS tb,
        MAX((cc.value + cc.advancement) / 10) FILTER (WHERE ch.name = 'Volontà') AS wpb
    FROM character_characteristics cc
    JOIN characteristics ch ON ch.id = cc.characteristic_id
    GROUP BY cc.character_id
),
hardy AS (
    SELECT ct.character_id, SUM(ct.advancement) AS advances
    FROM character_talent ct
    JOIN talent_specializations ts ON ts.id = ct.specialization_id
    JOIN talents t ON t.id = ts.talent_id
    WHERE t.name = 'Gagliardo'
    GROUP BY ct.character_id
),
computed AS (
    SELECT
        c.id,
        c.health_current,
        c.health_max,
        (CASE WHEN r.wounds_use_strength THEN b.sb ELSE 0 END)
            + 2 * b.tb + b.wpb + COALESCE(h.advances, 0) * b.tb AS max_wounds
    FROM characters c
    JOIN races r ON r.id = c.race_id
    -- a character without the characteristics gets a null max: the NOT NULL
    -- of health_current then aborts the whole script
    LEFT JOIN bonuses b ON b.character_id = c.id
    LEFT JOIN hardy h ON h.character_id = c.id
)
UPDATE characters c
SET health_current = LEAST(
    computed.health_current
        + GREATEST(computed.max_wounds - computed.health_max, 0),
    computed.max_wounds
)
FROM computed
WHERE c.id = computed.id;

ALTER TABLE characters DROP COLUMN health_max;

COMMIT;
