-- The arcane magic (WFRP 4e, chapter VIII): lores and spells.
--
-- - lores: one per specialization of Magia Arcana or Magia del Caos (e.g.
--   Magia Arcana (Bestie)), the only way a character gets a lore. Each lore
--   says which Incanalare it channels (the generic one when it has no Wind);
-- - spells: all the spells of the manual, of three kinds:
--     minor  (petty spells): with Magia Minore;
--     arcane: with any lore;
--     lore:   with the lore of lore_id;
-- - character_spells: the spells a character memorized. They show only while
--   it has the talent that gives access to them.
--
-- Range, targets and duration are text: they are often a formula
-- ("Bonus Volontà Round").
--
-- Run once on the warhammer database, before 2026-11-29-magic-data.sql:
--   psql -v ON_ERROR_STOP=1 -d warhammer -f <this file>

BEGIN;

CREATE TABLE lores (
    id bigint GENERATED ALWAYS AS IDENTITY,
    name varchar(64) NOT NULL,
    specialization_id bigint NOT NULL,
    wind_specialization_id bigint NOT NULL,
    description text NOT NULL,
    ingredients text,
    CONSTRAINT lores_pk PRIMARY KEY (id),
    CONSTRAINT lores_unique UNIQUE (name),
    CONSTRAINT lores_specialization_unique UNIQUE (specialization_id),
    CONSTRAINT lores_talent_specializations_fk
        FOREIGN KEY (specialization_id) REFERENCES talent_specializations(id),
    CONSTRAINT lores_ability_specializations_fk
        FOREIGN KEY (wind_specialization_id) REFERENCES ability_specializations(id)
);

CREATE TABLE spells (
    id bigint GENERATED ALWAYS AS IDENTITY,
    kind text NOT NULL,
    lore_id bigint,
    name varchar(64) NOT NULL,
    cn integer NOT NULL,
    range text NOT NULL,
    targets text NOT NULL,
    duration text NOT NULL,
    description text NOT NULL,
    CONSTRAINT spells_pk PRIMARY KEY (id),
    CONSTRAINT spells_unique UNIQUE NULLS NOT DISTINCT (lore_id, name),
    CONSTRAINT spells_kind_check CHECK (kind IN ('minor', 'arcane', 'lore')),
    CONSTRAINT spells_lore_check CHECK ((kind = 'lore') = (lore_id IS NOT NULL)),
    CONSTRAINT spells_cn_check CHECK (cn >= 0),
    CONSTRAINT spells_lores_fk FOREIGN KEY (lore_id) REFERENCES lores(id)
);

CREATE TABLE character_spells (
    id bigint GENERATED ALWAYS AS IDENTITY,
    character_id bigint NOT NULL,
    spell_id bigint NOT NULL,
    CONSTRAINT character_spells_pk PRIMARY KEY (id),
    CONSTRAINT character_spells_unique UNIQUE (character_id, spell_id),
    CONSTRAINT character_spells_characters_fk
        FOREIGN KEY (character_id) REFERENCES characters(id),
    CONSTRAINT character_spells_spells_fk
        FOREIGN KEY (spell_id) REFERENCES spells(id)
);

COMMIT;
