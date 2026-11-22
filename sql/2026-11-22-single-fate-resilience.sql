-- Fate and resilience become single values: they are spent and awarded, but
-- have no max of their own (the pools with a max are fortune and resolve).
--
-- The current value is kept, as it is the fate (resilience) left after
-- spending it; the max is dropped.
--
-- Run once on the warhammer database:
--   psql -v ON_ERROR_STOP=1 -d warhammer -f <this file>

BEGIN;

ALTER TABLE characters RENAME COLUMN fate_current TO fate;
ALTER TABLE characters DROP COLUMN fate_max;

ALTER TABLE characters RENAME COLUMN resilience_current TO resilience;
ALTER TABLE characters DROP COLUMN resilience_max;

COMMIT;
