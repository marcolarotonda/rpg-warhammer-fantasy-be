-- Hand-written: aligns the constraint names of production to the names Drizzle gives them.
-- Production was created by hand-written SQL before the migrations (0000_baseline was
-- recorded there as applied, not run), so 93 constraints kept their old names, while the
-- snapshots in drizzle/meta/ (and every database built from the migrations: development,
-- tests, demo) use Drizzle's. A generated migration that drops or alters one of them would
-- fail in production only. After this one the names are the same everywhere.
--
-- Each constraint is renamed only if it exists with its production name: elsewhere this does
-- nothing. Renaming changes the catalog only (for a primary key or unique, its index too):
-- no data is read or rewritten. Names compared by definition on a schema-only dump of
-- production (2026-12-22).
DO $$
DECLARE
    r record;
BEGIN
    FOR r IN SELECT * FROM (VALUES
        ('abilities',                   'abilities_characteristics_fk', 'abilities_characteristic_id_characteristics_id_fk'),
        ('abilities',                   'abilities_pk', 'abilities_pkey'),
        ('ability_specializations',     'ability_specializations_abilities_fk', 'ability_specializations_ability_id_abilities_id_fk'),
        ('armour_qualities',            'armour_qualities_armour_id_fkey', 'armour_qualities_armour_id_armour_id_fk'),
        ('armour_qualities',            'armour_qualities_quality_id_fkey', 'armour_qualities_quality_id_item_qualities_id_fk'),
        ('blessings',                   'blessings_pk', 'blessings_pkey'),
        ('career_abilities',            'career_abilities_careers_fk', 'career_abilities_career_id_careers_id_fk'),
        ('career_abilities',            'career_abilities_specializations_fk', 'career_abilities_specialization_id_ability_specializations_id_f'),
        ('career_characteristics',      'career_characteristics_careers_fk', 'career_characteristics_career_id_careers_id_fk'),
        ('career_characteristics',      'career_characteristics_characteristics_fk', 'career_characteristics_characteristic_id_characteristics_id_fk'),
        ('career_characteristics',      'career_characteristics_pk', 'career_characteristics_pkey'),
        ('career_status',               'career_status_careers_fk', 'career_status_career_id_careers_id_fk'),
        ('career_status',               'career_status_tiers_fk', 'career_status_tier_id_tiers_id_fk'),
        ('career_status',               'career_status_pk', 'career_status_pkey'),
        ('career_talents',              'career_talents_careers_fk', 'career_talents_career_id_careers_id_fk'),
        ('career_talents',              'career_talents_specializations_fk', 'career_talents_specialization_id_talent_specializations_id_fk'),
        ('career_talents',              'career_talents_pk', 'career_talents_pkey'),
        ('careers',                     'careers_classes_fk', 'careers_class_id_classes_id_fk'),
        ('careers',                     'careers_pk', 'careers_pkey'),
        ('character_abilities',         'character_abilities_ability_specializations_fk', 'character_abilities_specialization_id_ability_specializations_i'),
        ('character_abilities',         'character_abilities_characters_fk', 'character_abilities_character_id_characters_id_fk'),
        ('character_abilities',         'character_abilities_pk', 'character_abilities_pkey'),
        ('character_armour',            'character_armour_armour_id_fkey', 'character_armour_armour_id_armour_id_fk'),
        ('character_armour',            'character_armour_character_id_fkey', 'character_armour_character_id_characters_id_fk'),
        ('character_armour_qualities',  'character_armour_qualities_character_armour_id_fkey', 'character_armour_qualities_character_armour_id_character_armour'),
        ('character_armour_qualities',  'character_armour_qualities_quality_id_fkey', 'character_armour_qualities_quality_id_item_qualities_id_fk'),
        ('character_career',            'character_career_careers_fk', 'character_career_career_id_careers_id_fk'),
        ('character_career',            'character_career_characters_fk', 'character_career_character_id_characters_id_fk'),
        ('character_career',            'character_career_pk', 'character_career_pkey'),
        ('character_characteristics',   'character_characteristics_characteristics_fk', 'character_characteristics_characteristic_id_characteristics_id_'),
        ('character_characteristics',   'character_characteristics_characters_fk', 'character_characteristics_character_id_characters_id_fk'),
        ('character_characteristics',   'character_characteristics_pk', 'character_characteristics_pkey'),
        ('character_items',             'character_items_character_id_fkey', 'character_items_character_id_characters_id_fk'),
        ('character_miracles',          'character_miracles_characters_fk', 'character_miracles_character_id_characters_id_fk'),
        ('character_miracles',          'character_miracles_miracles_fk', 'character_miracles_miracle_id_miracles_id_fk'),
        ('character_miracles',          'character_miracles_pk', 'character_miracles_pkey'),
        ('character_spells',            'character_spells_characters_fk', 'character_spells_character_id_characters_id_fk'),
        ('character_spells',            'character_spells_spells_fk', 'character_spells_spell_id_spells_id_fk'),
        ('character_spells',            'character_spells_pk', 'character_spells_pkey'),
        ('character_talent',            'character_talent_characters_fk', 'character_talent_character_id_characters_id_fk'),
        ('character_talent',            'character_talent_specializations_fk', 'character_talent_specialization_id_talent_specializations_id_fk'),
        ('character_talent',            'character_talent_pk', 'character_talent_pkey'),
        ('character_weapon_qualities',  'character_weapon_qualities_character_weapon_id_fkey', 'character_weapon_qualities_character_weapon_id_character_weapon'),
        ('character_weapon_qualities',  'character_weapon_qualities_quality_id_fkey', 'character_weapon_qualities_quality_id_item_qualities_id_fk'),
        ('character_weapons',           'character_weapons_character_id_fkey', 'character_weapons_character_id_characters_id_fk'),
        ('character_weapons',           'character_weapons_weapon_id_fkey', 'character_weapons_weapon_id_weapons_id_fk'),
        ('characteristics',             'characteristic_id', 'characteristics_pkey'),
        ('characters',                  'characters_races_fk', 'characters_race_id_races_id_fk'),
        ('characters',                  'characters_tiers_fk', 'characters_tier_id_tiers_id_fk'),
        ('characters',                  'characters_users_fk', 'characters_user_id_users_id_fk'),
        ('characters',                  'characters_pk', 'characters_pkey'),
        ('classes',                     'classes_pk', 'classes_pkey'),
        ('cult_blessings',              'cult_blessings_blessings_fk', 'cult_blessings_blessing_id_blessings_id_fk'),
        ('cult_blessings',              'cult_blessings_cults_fk', 'cult_blessings_cult_id_cults_id_fk'),
        ('cults',                       'cults_blessing_specializations_fk', 'cults_blessing_specialization_id_talent_specializations_id_fk'),
        ('cults',                       'cults_invocation_specializations_fk', 'cults_invocation_specialization_id_talent_specializations_id_fk'),
        ('cults',                       'cults_pk', 'cults_pkey'),
        ('lores',                       'lores_ability_specializations_fk', 'lores_wind_specialization_id_ability_specializations_id_fk'),
        ('lores',                       'lores_talent_specializations_fk', 'lores_specialization_id_talent_specializations_id_fk'),
        ('lores',                       'lores_pk', 'lores_pkey'),
        ('miracles',                    'miracles_cults_fk', 'miracles_cult_id_cults_id_fk'),
        ('miracles',                    'miracles_pk', 'miracles_pkey'),
        ('race_abilities',              'race_abilities_ability_specializations_fk', 'race_abilities_specialization_id_ability_specializations_id_fk'),
        ('race_abilities',              'race_abilities_races_fk', 'race_abilities_race_id_races_id_fk'),
        ('race_abilities',              'race_abilities_pk', 'race_abilities_pkey'),
        ('race_characteristics',        'race_characteristics_characteristic_id_fkey', 'race_characteristics_characteristic_id_characteristics_id_fk'),
        ('race_characteristics',        'race_characteristics_race_id_fkey', 'race_characteristics_race_id_races_id_fk'),
        ('race_random_talents',         'race_random_talents_races_fk', 'race_random_talents_race_id_races_id_fk'),
        ('race_random_talents',         'race_random_talents_pk', 'race_random_talents_pkey'),
        ('race_talent_group_options',   'race_talent_group_options_race_talent_groups_fk', 'race_talent_group_options_race_talent_group_id_race_talent_grou'),
        ('race_talent_group_options',   'race_talent_group_options_specializations_fk', 'race_talent_group_options_specialization_id_talent_specializati'),
        ('race_talent_group_options',   'race_talent_group_options_pk', 'race_talent_group_options_pkey'),
        ('race_talent_groups',          'race_talent_groups_races_fk', 'race_talent_groups_race_id_races_id_fk'),
        ('race_talent_groups',          'race_talent_groups_pk', 'race_talent_groups_pkey'),
        ('race_talents',                'race_talents_races_fk', 'race_talents_race_id_races_id_fk'),
        ('race_talents',                'race_talents_specializations_fk', 'race_talents_specialization_id_talent_specializations_id_fk'),
        ('race_talents',                'race_talents_pk', 'race_talents_pkey'),
        ('races',                       'races_pk', 'races_pkey'),
        ('roles',                       'roles_pk', 'roles_pkey'),
        ('roles',                       'roles_unique', 'roles_name_unique'),
        ('spells',                      'spells_lores_fk', 'spells_lore_id_lores_id_fk'),
        ('spells',                      'spells_pk', 'spells_pkey'),
        ('talent_specializations',      'talent_specializations_talents_fk', 'talent_specializations_talent_id_talents_id_fk'),
        ('talents',                     'talents_max_characteristic_id_fkey', 'talents_max_characteristic_id_characteristics_id_fk'),
        ('talents',                     'talents_pk', 'talents_pkey'),
        ('tiers',                       'tiers_pk', 'tiers_pkey'),
        ('user_roles',                  'user_roles_roles_fk', 'user_roles_role_id_roles_id_fk'),
        ('user_roles',                  'user_roles_users_fk', 'user_roles_user_id_users_id_fk'),
        ('user_roles',                  'user_roles_pk', 'user_roles_pkey'),
        ('users',                       'user_pk', 'users_pkey'),
        ('users',                       'user_id_key', 'users_user_id_unique'),
        ('weapon_qualities',            'weapon_qualities_quality_id_fkey', 'weapon_qualities_quality_id_item_qualities_id_fk'),
        ('weapon_qualities',            'weapon_qualities_weapon_id_fkey', 'weapon_qualities_weapon_id_weapons_id_fk')
    ) AS v(tbl, old_name, new_name)
    LOOP
        IF EXISTS (
            SELECT 1 FROM pg_constraint
            WHERE conrelid = format('public.%I', r.tbl)::regclass AND conname = r.old_name
        ) THEN
            EXECUTE format('ALTER TABLE public.%I RENAME CONSTRAINT %I TO %I', r.tbl, r.old_name, r.new_name);
        END IF;
    END LOOP;
END $$;
