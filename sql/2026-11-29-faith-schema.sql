-- The faith of the Blessed (WFRP 4e, chapter VII): cults, blessings, miracles
-- and Sin Points.
--
-- - cults: one per god, linked to the specializations of the talents
--   Benedizione and Invocazione (e.g. Benedizione (Sigmar)), the only way a
--   character gets the powers of a cult;
-- - blessings: shared by several cults (cult_blessings). The talent
--   Benedizione gives all those of its cult: a character has no rows of its own;
-- - miracles: each of one cult. The character picks them (character_miracles)
--   and sees them only while it has Invocazione of that cult;
-- - characters.sin: the Sin Points, with no max.
--
-- Range, targets and duration are text: miracles often give a formula
-- ("Bonus Socialità Round").
--
-- Run once on the warhammer database, before 2026-11-29-faith-data.sql:
--   psql -v ON_ERROR_STOP=1 -d warhammer -f <this file>

BEGIN;

CREATE TABLE cults (
    id bigint GENERATED ALWAYS AS IDENTITY,
    name varchar(64) NOT NULL,
    blessing_specialization_id bigint NOT NULL,
    invocation_specialization_id bigint NOT NULL,
    CONSTRAINT cults_pk PRIMARY KEY (id),
    CONSTRAINT cults_unique UNIQUE (name),
    CONSTRAINT cults_blessing_unique UNIQUE (blessing_specialization_id),
    CONSTRAINT cults_invocation_unique UNIQUE (invocation_specialization_id),
    CONSTRAINT cults_blessing_specializations_fk
        FOREIGN KEY (blessing_specialization_id) REFERENCES talent_specializations(id),
    CONSTRAINT cults_invocation_specializations_fk
        FOREIGN KEY (invocation_specialization_id) REFERENCES talent_specializations(id)
);

CREATE TABLE blessings (
    id bigint GENERATED ALWAYS AS IDENTITY,
    name varchar(64) NOT NULL,
    range text NOT NULL,
    targets text NOT NULL,
    duration text NOT NULL,
    description text NOT NULL,
    CONSTRAINT blessings_pk PRIMARY KEY (id),
    CONSTRAINT blessings_unique UNIQUE (name)
);

CREATE TABLE cult_blessings (
    cult_id bigint NOT NULL,
    blessing_id bigint NOT NULL,
    CONSTRAINT cult_blessings_pk PRIMARY KEY (cult_id, blessing_id),
    CONSTRAINT cult_blessings_cults_fk FOREIGN KEY (cult_id) REFERENCES cults(id),
    CONSTRAINT cult_blessings_blessings_fk FOREIGN KEY (blessing_id) REFERENCES blessings(id)
);

CREATE TABLE miracles (
    id bigint GENERATED ALWAYS AS IDENTITY,
    cult_id bigint NOT NULL,
    name varchar(64) NOT NULL,
    range text NOT NULL,
    targets text NOT NULL,
    duration text NOT NULL,
    description text NOT NULL,
    CONSTRAINT miracles_pk PRIMARY KEY (id),
    CONSTRAINT miracles_unique UNIQUE (cult_id, name),
    CONSTRAINT miracles_cults_fk FOREIGN KEY (cult_id) REFERENCES cults(id)
);

CREATE TABLE character_miracles (
    id bigint GENERATED ALWAYS AS IDENTITY,
    character_id bigint NOT NULL,
    miracle_id bigint NOT NULL,
    CONSTRAINT character_miracles_pk PRIMARY KEY (id),
    CONSTRAINT character_miracles_unique UNIQUE (character_id, miracle_id),
    CONSTRAINT character_miracles_characters_fk
        FOREIGN KEY (character_id) REFERENCES characters(id),
    CONSTRAINT character_miracles_miracles_fk
        FOREIGN KEY (miracle_id) REFERENCES miracles(id)
);

ALTER TABLE characters
    ADD COLUMN sin bigint NOT NULL DEFAULT 0,
    ADD CONSTRAINT characters_sin_check CHECK (sin >= 0);

COMMIT;
