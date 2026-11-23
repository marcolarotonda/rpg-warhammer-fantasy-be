-- A character's weapon can be wielded: only a wielded shield adds its Armour
-- Points (Scudo quality). Like the worn flag of armour, a weapon is added not
-- wielded: the existing ones start not wielded too.
--
-- Run once on the warhammer database:
--   psql -v ON_ERROR_STOP=1 -d warhammer -f <this file>

BEGIN;

ALTER TABLE character_weapons
    ADD COLUMN wielded boolean NOT NULL DEFAULT false;

COMMIT;
