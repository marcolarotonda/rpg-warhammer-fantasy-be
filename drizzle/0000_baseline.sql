CREATE TABLE "abilities" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "abilities_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"name" varchar(64) NOT NULL,
	"basic" boolean NOT NULL,
	"group" boolean NOT NULL,
	"characteristic_id" bigint NOT NULL,
	CONSTRAINT "abilities_unique" UNIQUE("name")
);
--> statement-breakpoint
CREATE TABLE "ability_specializations" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "ability_specializations_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"ability_id" bigint NOT NULL,
	"name" varchar(64),
	CONSTRAINT "ability_specializations_unique" UNIQUE NULLS NOT DISTINCT("ability_id","name")
);
--> statement-breakpoint
CREATE TABLE "armour_qualities" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "armour_qualities_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"armour_id" bigint NOT NULL,
	"quality_id" bigint NOT NULL,
	"grade" bigint,
	CONSTRAINT "armour_qualities_unique" UNIQUE("armour_id","quality_id")
);
--> statement-breakpoint
CREATE TABLE "armour" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "armour_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"name" varchar(256) NOT NULL,
	"group" varchar(64) NOT NULL,
	"covers_head" boolean DEFAULT false NOT NULL,
	"covers_arms" boolean DEFAULT false NOT NULL,
	"covers_body" boolean DEFAULT false NOT NULL,
	"covers_legs" boolean DEFAULT false NOT NULL,
	"ap" bigint NOT NULL,
	"penalty" varchar(128),
	"encumbrance" bigint,
	"price_gold" bigint,
	"price_silver" bigint,
	"price_copper" bigint,
	"availability" varchar(16),
	"notes" text,
	CONSTRAINT "armour_name" UNIQUE("name"),
	CONSTRAINT "armour_locations_check" CHECK (covers_head OR covers_arms OR covers_body OR covers_legs),
	CONSTRAINT "armour_ap_check" CHECK (ap >= 0)
);
--> statement-breakpoint
CREATE TABLE "blessings" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "blessings_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"name" varchar(64) NOT NULL,
	"range" text NOT NULL,
	"targets" text NOT NULL,
	"duration" text NOT NULL,
	"description" text NOT NULL,
	CONSTRAINT "blessings_unique" UNIQUE("name")
);
--> statement-breakpoint
CREATE TABLE "career_abilities" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "career_abilities_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"career_id" bigint NOT NULL,
	"specialization_id" bigint NOT NULL,
	"level" bigint NOT NULL,
	"choice_group" smallint,
	CONSTRAINT "career_abilities_unique" UNIQUE("career_id","specialization_id","level")
);
--> statement-breakpoint
CREATE TABLE "career_characteristics" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "career_characteristics_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"career_id" bigint NOT NULL,
	"characteristic_id" bigint NOT NULL,
	"level" bigint NOT NULL,
	CONSTRAINT "career_characteristics_unique" UNIQUE("career_id","characteristic_id")
);
--> statement-breakpoint
CREATE TABLE "career_status" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "career_status_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"career_id" bigint NOT NULL,
	"level" bigint NOT NULL,
	"tier_id" bigint NOT NULL,
	"standing" bigint NOT NULL,
	"name" varchar(64) NOT NULL,
	CONSTRAINT "career_status_unique" UNIQUE("career_id","level")
);
--> statement-breakpoint
CREATE TABLE "career_talents" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "career_talents_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"career_id" bigint NOT NULL,
	"level" bigint NOT NULL,
	"specialization_id" bigint NOT NULL,
	"choice_group" smallint,
	CONSTRAINT "career_talents_unique" UNIQUE("career_id","specialization_id","level")
);
--> statement-breakpoint
CREATE TABLE "careers" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "careers_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"name" varchar(64) NOT NULL,
	"class_id" bigint NOT NULL,
	CONSTRAINT "careers_unique" UNIQUE("name")
);
--> statement-breakpoint
CREATE TABLE "character_abilities" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "character_abilities_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"character_id" bigint NOT NULL,
	"specialization_id" bigint NOT NULL,
	"advancement" bigint DEFAULT 0 NOT NULL,
	CONSTRAINT "character_abilities_unique" UNIQUE("character_id","specialization_id")
);
--> statement-breakpoint
CREATE TABLE "character_armour_qualities" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "character_armour_qualities_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"character_armour_id" bigint NOT NULL,
	"quality_id" bigint NOT NULL,
	"grade" bigint,
	CONSTRAINT "character_armour_qualities_unique" UNIQUE("character_armour_id","quality_id")
);
--> statement-breakpoint
CREATE TABLE "character_armour" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "character_armour_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"character_id" bigint NOT NULL,
	"armour_id" bigint,
	"name" varchar(256) NOT NULL,
	"group" varchar(64) NOT NULL,
	"covers_head" boolean DEFAULT false NOT NULL,
	"covers_arms" boolean DEFAULT false NOT NULL,
	"covers_body" boolean DEFAULT false NOT NULL,
	"covers_legs" boolean DEFAULT false NOT NULL,
	"ap" bigint NOT NULL,
	"penalty" varchar(128),
	"price_gold" bigint,
	"price_silver" bigint,
	"price_copper" bigint,
	"notes" text,
	"worn" boolean DEFAULT false NOT NULL,
	CONSTRAINT "character_armour_locations_check" CHECK (covers_head OR covers_arms OR covers_body OR covers_legs),
	CONSTRAINT "character_armour_ap_check" CHECK (ap >= 0)
);
--> statement-breakpoint
CREATE TABLE "character_career" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "character_career_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"character_id" bigint NOT NULL,
	"career_id" bigint NOT NULL,
	"level" bigint DEFAULT 1 NOT NULL,
	"order" bigint NOT NULL,
	CONSTRAINT "character_career_unique" UNIQUE("character_id","career_id")
);
--> statement-breakpoint
CREATE TABLE "character_characteristics" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "character_characteristics_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"character_id" bigint NOT NULL,
	"characteristic_id" bigint NOT NULL,
	"value" bigint NOT NULL,
	"advancement" bigint DEFAULT 0 NOT NULL,
	CONSTRAINT "character_characteristics_unique" UNIQUE("character_id","characteristic_id")
);
--> statement-breakpoint
CREATE TABLE "character_items" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "character_items_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"character_id" bigint NOT NULL,
	"name" varchar(256) NOT NULL,
	"quantity" bigint DEFAULT 1 NOT NULL,
	"price_gold" bigint,
	"price_silver" bigint,
	"price_copper" bigint,
	CONSTRAINT "character_items_unique" UNIQUE("character_id","name")
);
--> statement-breakpoint
CREATE TABLE "character_miracles" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "character_miracles_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"character_id" bigint NOT NULL,
	"miracle_id" bigint NOT NULL,
	CONSTRAINT "character_miracles_unique" UNIQUE("character_id","miracle_id")
);
--> statement-breakpoint
CREATE TABLE "character_spells" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "character_spells_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"character_id" bigint NOT NULL,
	"spell_id" bigint NOT NULL,
	CONSTRAINT "character_spells_unique" UNIQUE("character_id","spell_id")
);
--> statement-breakpoint
CREATE TABLE "character_talent" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "character_talent_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"character_id" bigint NOT NULL,
	"advancement" bigint DEFAULT 1 NOT NULL,
	"specialization_id" bigint NOT NULL,
	CONSTRAINT "character_talent_unique" UNIQUE("character_id","specialization_id")
);
--> statement-breakpoint
CREATE TABLE "character_weapon_qualities" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "character_weapon_qualities_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"character_weapon_id" bigint NOT NULL,
	"quality_id" bigint NOT NULL,
	"grade" bigint,
	CONSTRAINT "character_weapon_qualities_unique" UNIQUE("character_weapon_id","quality_id")
);
--> statement-breakpoint
CREATE TABLE "character_weapons" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "character_weapons_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"character_id" bigint NOT NULL,
	"weapon_id" bigint,
	"name" varchar(256) NOT NULL,
	"group" varchar(64) NOT NULL,
	"kind" varchar(16) NOT NULL,
	"two_handed" boolean DEFAULT false NOT NULL,
	"reach" varchar(16),
	"range" varchar(32),
	"damage" bigint,
	"damage_adds_sb" boolean DEFAULT false NOT NULL,
	"price_gold" bigint,
	"price_silver" bigint,
	"price_copper" bigint,
	"notes" text,
	"wielded" boolean DEFAULT false NOT NULL,
	CONSTRAINT "character_weapons_kind_check" CHECK ((kind = 'melee' AND range IS NULL) OR (kind = 'ranged' AND reach IS NULL)),
	CONSTRAINT "character_weapons_reach_check" CHECK (reach IS NULL OR reach IN ('Personale', 'Molto Corta', 'Corta', 'Media', 'Lunga', 'Molto Lunga', 'Enorme'))
);
--> statement-breakpoint
CREATE TABLE "characteristics" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "characteristics_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"name" varchar(32) NOT NULL,
	"order" integer NOT NULL,
	CONSTRAINT "characteristic_name" UNIQUE("name"),
	CONSTRAINT "characteristics_unique" UNIQUE("order")
);
--> statement-breakpoint
CREATE TABLE "characters" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "characters_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"user_id" bigint NOT NULL,
	"name" varchar(256) NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"race_id" bigint NOT NULL,
	"exp_actual" bigint DEFAULT 0 NOT NULL,
	"exp_spent" bigint DEFAULT 0 NOT NULL,
	"money_copper" bigint DEFAULT 0 NOT NULL,
	"money_silver" bigint DEFAULT 0 NOT NULL,
	"money_gold" bigint DEFAULT 0 NOT NULL,
	"movement" bigint NOT NULL,
	"health_current" bigint NOT NULL,
	"fate" bigint NOT NULL,
	"fortune_current" bigint NOT NULL,
	"resilience" bigint NOT NULL,
	"resolve_current" bigint NOT NULL,
	"extra_points" bigint DEFAULT 0 NOT NULL,
	"tier_id" bigint NOT NULL,
	"standing" bigint NOT NULL,
	"sin" bigint DEFAULT 0 NOT NULL,
	CONSTRAINT "characters_unique" UNIQUE("user_id","name"),
	CONSTRAINT "characters_extra_points_check" CHECK (extra_points >= 0),
	CONSTRAINT "characters_sin_check" CHECK (sin >= 0)
);
--> statement-breakpoint
CREATE TABLE "classes" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "classes_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"name" varchar(64) NOT NULL,
	CONSTRAINT "classes_unique" UNIQUE("name")
);
--> statement-breakpoint
CREATE TABLE "cult_blessings" (
	"cult_id" bigint NOT NULL,
	"blessing_id" bigint NOT NULL,
	CONSTRAINT "cult_blessings_pk" PRIMARY KEY("cult_id","blessing_id")
);
--> statement-breakpoint
CREATE TABLE "cults" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "cults_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"name" varchar(64) NOT NULL,
	"blessing_specialization_id" bigint NOT NULL,
	"invocation_specialization_id" bigint NOT NULL,
	CONSTRAINT "cults_unique" UNIQUE("name"),
	CONSTRAINT "cults_blessing_unique" UNIQUE("blessing_specialization_id"),
	CONSTRAINT "cults_invocation_unique" UNIQUE("invocation_specialization_id")
);
--> statement-breakpoint
CREATE TABLE "initiative" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "initiative_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"combatant" varchar(64) NOT NULL,
	"value" integer NOT NULL,
	"agility" integer NOT NULL,
	"order" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "item_qualities" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "item_qualities_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"name" varchar(64) NOT NULL,
	"kind" varchar(16) NOT NULL,
	"graded" boolean DEFAULT false NOT NULL,
	"applies_to" varchar(16) NOT NULL,
	"description" text NOT NULL,
	CONSTRAINT "item_qualities_name" UNIQUE("name"),
	CONSTRAINT "item_qualities_kind_check" CHECK (kind IN ('quality', 'flaw')),
	CONSTRAINT "item_qualities_applies_to_check" CHECK (applies_to IN ('weapon', 'armour', 'any'))
);
--> statement-breakpoint
CREATE TABLE "lores" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "lores_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"name" varchar(64) NOT NULL,
	"specialization_id" bigint NOT NULL,
	"wind_specialization_id" bigint NOT NULL,
	"description" text NOT NULL,
	"ingredients" text,
	CONSTRAINT "lores_unique" UNIQUE("name"),
	CONSTRAINT "lores_specialization_unique" UNIQUE("specialization_id")
);
--> statement-breakpoint
CREATE TABLE "miracles" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "miracles_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"cult_id" bigint NOT NULL,
	"name" varchar(64) NOT NULL,
	"range" text NOT NULL,
	"targets" text NOT NULL,
	"duration" text NOT NULL,
	"description" text NOT NULL,
	CONSTRAINT "miracles_unique" UNIQUE("cult_id","name")
);
--> statement-breakpoint
CREATE TABLE "race_abilities" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "race_abilities_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"race_id" bigint NOT NULL,
	"specialization_id" bigint NOT NULL,
	CONSTRAINT "race_abilities_unique" UNIQUE("race_id","specialization_id")
);
--> statement-breakpoint
CREATE TABLE "race_characteristics" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "race_characteristics_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"race_id" bigint NOT NULL,
	"characteristic_id" bigint NOT NULL,
	"modifier" integer NOT NULL,
	CONSTRAINT "race_characteristics_unique" UNIQUE("race_id","characteristic_id")
);
--> statement-breakpoint
CREATE TABLE "race_random_talents" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "race_random_talents_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"race_id" bigint NOT NULL,
	"count" bigint NOT NULL,
	CONSTRAINT "race_random_talents_unique" UNIQUE("race_id")
);
--> statement-breakpoint
CREATE TABLE "race_talent_group_options" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "race_talent_group_options_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"race_talent_group_id" bigint NOT NULL,
	"specialization_id" bigint NOT NULL,
	CONSTRAINT "race_talent_group_options_unique" UNIQUE("race_talent_group_id","specialization_id")
);
--> statement-breakpoint
CREATE TABLE "race_talent_groups" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "race_talent_groups_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"race_id" bigint NOT NULL
);
--> statement-breakpoint
CREATE TABLE "race_talents" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "race_talents_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"race_id" bigint NOT NULL,
	"specialization_id" bigint NOT NULL,
	CONSTRAINT "race_talents_unique" UNIQUE("race_id","specialization_id")
);
--> statement-breakpoint
CREATE TABLE "races" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "races_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"name" varchar(64) NOT NULL,
	"fate" integer NOT NULL,
	"resilience" integer NOT NULL,
	"extra_points" integer NOT NULL,
	"movement" integer NOT NULL,
	"wounds_use_strength" boolean NOT NULL,
	CONSTRAINT "races_unique" UNIQUE("name"),
	CONSTRAINT "races_values_check" CHECK ((fate >= 0) AND (resilience >= 0) AND (extra_points >= 0) AND (movement > 0))
);
--> statement-breakpoint
CREATE TABLE "roles" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "roles_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"name" varchar(256) NOT NULL,
	CONSTRAINT "roles_name_unique" UNIQUE("name")
);
--> statement-breakpoint
CREATE TABLE "spells" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "spells_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"kind" text NOT NULL,
	"lore_id" bigint,
	"name" varchar(64) NOT NULL,
	"cn" integer NOT NULL,
	"range" text NOT NULL,
	"targets" text NOT NULL,
	"duration" text NOT NULL,
	"description" text NOT NULL,
	CONSTRAINT "spells_unique" UNIQUE NULLS NOT DISTINCT("lore_id","name"),
	CONSTRAINT "spells_kind_check" CHECK (kind IN ('minor', 'arcane', 'lore')),
	CONSTRAINT "spells_lore_check" CHECK ((kind = 'lore') = (lore_id IS NOT NULL)),
	CONSTRAINT "spells_cn_check" CHECK (cn >= 0)
);
--> statement-breakpoint
CREATE TABLE "talent_specializations" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "talent_specializations_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"talent_id" bigint NOT NULL,
	"name" varchar(64),
	CONSTRAINT "talent_specializations_unique" UNIQUE NULLS NOT DISTINCT("talent_id","name")
);
--> statement-breakpoint
CREATE TABLE "talents" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "talents_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"name" varchar(64) NOT NULL,
	"description" text NOT NULL,
	"group" boolean NOT NULL,
	"max_type" text NOT NULL,
	"max_value" integer,
	"max_characteristic_id" bigint,
	"tests" text,
	CONSTRAINT "talents_unique" UNIQUE("name"),
	CONSTRAINT "talents_max_type_check" CHECK (max_type = ANY (ARRAY['fixed'::text, 'characteristic_bonus'::text, 'unlimited'::text, 'special'::text])),
	CONSTRAINT "talents_max_consistency_check" CHECK ((max_type = 'fixed' AND max_value > 0 AND max_characteristic_id IS NULL)
                OR (max_type = 'characteristic_bonus' AND max_value IS NULL AND max_characteristic_id IS NOT NULL)
                OR (max_type IN ('unlimited', 'special') AND max_value IS NULL AND max_characteristic_id IS NULL))
);
--> statement-breakpoint
CREATE TABLE "tiers" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "tiers_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"name" varchar NOT NULL,
	"order" bigint NOT NULL,
	CONSTRAINT "tiers_unique" UNIQUE("name")
);
--> statement-breakpoint
CREATE TABLE "user_roles" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "user_roles_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"user_id" bigint NOT NULL,
	"role_id" bigint NOT NULL,
	CONSTRAINT "user_roles_unique" UNIQUE("user_id","role_id")
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "users_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"user_id" uuid NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "users_user_id_unique" UNIQUE("user_id")
);
--> statement-breakpoint
CREATE TABLE "weapon_qualities" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "weapon_qualities_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"weapon_id" bigint NOT NULL,
	"quality_id" bigint NOT NULL,
	"grade" bigint,
	CONSTRAINT "weapon_qualities_unique" UNIQUE("weapon_id","quality_id")
);
--> statement-breakpoint
CREATE TABLE "weapons" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "weapons_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"name" varchar(256) NOT NULL,
	"group" varchar(64) NOT NULL,
	"kind" varchar(16) NOT NULL,
	"two_handed" boolean DEFAULT false NOT NULL,
	"reach" varchar(16),
	"range" varchar(32),
	"damage" bigint,
	"damage_adds_sb" boolean DEFAULT false NOT NULL,
	"encumbrance" bigint,
	"price_gold" bigint,
	"price_silver" bigint,
	"price_copper" bigint,
	"availability" varchar(16),
	"notes" text,
	CONSTRAINT "weapons_name" UNIQUE("name"),
	CONSTRAINT "weapons_kind_check" CHECK ((kind = 'melee' AND range IS NULL) OR (kind = 'ranged' AND reach IS NULL)),
	CONSTRAINT "weapons_reach_check" CHECK (reach IS NULL OR reach IN ('Personale', 'Molto Corta', 'Corta', 'Media', 'Lunga', 'Molto Lunga', 'Enorme'))
);
--> statement-breakpoint
ALTER TABLE "abilities" ADD CONSTRAINT "abilities_characteristic_id_characteristics_id_fk" FOREIGN KEY ("characteristic_id") REFERENCES "public"."characteristics"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ability_specializations" ADD CONSTRAINT "ability_specializations_ability_id_abilities_id_fk" FOREIGN KEY ("ability_id") REFERENCES "public"."abilities"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "armour_qualities" ADD CONSTRAINT "armour_qualities_armour_id_armour_id_fk" FOREIGN KEY ("armour_id") REFERENCES "public"."armour"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "armour_qualities" ADD CONSTRAINT "armour_qualities_quality_id_item_qualities_id_fk" FOREIGN KEY ("quality_id") REFERENCES "public"."item_qualities"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "career_abilities" ADD CONSTRAINT "career_abilities_career_id_careers_id_fk" FOREIGN KEY ("career_id") REFERENCES "public"."careers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "career_abilities" ADD CONSTRAINT "career_abilities_specialization_id_ability_specializations_id_fk" FOREIGN KEY ("specialization_id") REFERENCES "public"."ability_specializations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "career_characteristics" ADD CONSTRAINT "career_characteristics_career_id_careers_id_fk" FOREIGN KEY ("career_id") REFERENCES "public"."careers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "career_characteristics" ADD CONSTRAINT "career_characteristics_characteristic_id_characteristics_id_fk" FOREIGN KEY ("characteristic_id") REFERENCES "public"."characteristics"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "career_status" ADD CONSTRAINT "career_status_career_id_careers_id_fk" FOREIGN KEY ("career_id") REFERENCES "public"."careers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "career_status" ADD CONSTRAINT "career_status_tier_id_tiers_id_fk" FOREIGN KEY ("tier_id") REFERENCES "public"."tiers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "career_talents" ADD CONSTRAINT "career_talents_career_id_careers_id_fk" FOREIGN KEY ("career_id") REFERENCES "public"."careers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "career_talents" ADD CONSTRAINT "career_talents_specialization_id_talent_specializations_id_fk" FOREIGN KEY ("specialization_id") REFERENCES "public"."talent_specializations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "careers" ADD CONSTRAINT "careers_class_id_classes_id_fk" FOREIGN KEY ("class_id") REFERENCES "public"."classes"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "character_abilities" ADD CONSTRAINT "character_abilities_character_id_characters_id_fk" FOREIGN KEY ("character_id") REFERENCES "public"."characters"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "character_abilities" ADD CONSTRAINT "character_abilities_specialization_id_ability_specializations_id_fk" FOREIGN KEY ("specialization_id") REFERENCES "public"."ability_specializations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "character_armour_qualities" ADD CONSTRAINT "character_armour_qualities_character_armour_id_character_armour_id_fk" FOREIGN KEY ("character_armour_id") REFERENCES "public"."character_armour"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "character_armour_qualities" ADD CONSTRAINT "character_armour_qualities_quality_id_item_qualities_id_fk" FOREIGN KEY ("quality_id") REFERENCES "public"."item_qualities"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "character_armour" ADD CONSTRAINT "character_armour_character_id_characters_id_fk" FOREIGN KEY ("character_id") REFERENCES "public"."characters"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "character_armour" ADD CONSTRAINT "character_armour_armour_id_armour_id_fk" FOREIGN KEY ("armour_id") REFERENCES "public"."armour"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "character_career" ADD CONSTRAINT "character_career_character_id_characters_id_fk" FOREIGN KEY ("character_id") REFERENCES "public"."characters"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "character_career" ADD CONSTRAINT "character_career_career_id_careers_id_fk" FOREIGN KEY ("career_id") REFERENCES "public"."careers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "character_characteristics" ADD CONSTRAINT "character_characteristics_character_id_characters_id_fk" FOREIGN KEY ("character_id") REFERENCES "public"."characters"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "character_characteristics" ADD CONSTRAINT "character_characteristics_characteristic_id_characteristics_id_fk" FOREIGN KEY ("characteristic_id") REFERENCES "public"."characteristics"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "character_items" ADD CONSTRAINT "character_items_character_id_characters_id_fk" FOREIGN KEY ("character_id") REFERENCES "public"."characters"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "character_miracles" ADD CONSTRAINT "character_miracles_character_id_characters_id_fk" FOREIGN KEY ("character_id") REFERENCES "public"."characters"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "character_miracles" ADD CONSTRAINT "character_miracles_miracle_id_miracles_id_fk" FOREIGN KEY ("miracle_id") REFERENCES "public"."miracles"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "character_spells" ADD CONSTRAINT "character_spells_character_id_characters_id_fk" FOREIGN KEY ("character_id") REFERENCES "public"."characters"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "character_spells" ADD CONSTRAINT "character_spells_spell_id_spells_id_fk" FOREIGN KEY ("spell_id") REFERENCES "public"."spells"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "character_talent" ADD CONSTRAINT "character_talent_character_id_characters_id_fk" FOREIGN KEY ("character_id") REFERENCES "public"."characters"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "character_talent" ADD CONSTRAINT "character_talent_specialization_id_talent_specializations_id_fk" FOREIGN KEY ("specialization_id") REFERENCES "public"."talent_specializations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "character_weapon_qualities" ADD CONSTRAINT "character_weapon_qualities_character_weapon_id_character_weapons_id_fk" FOREIGN KEY ("character_weapon_id") REFERENCES "public"."character_weapons"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "character_weapon_qualities" ADD CONSTRAINT "character_weapon_qualities_quality_id_item_qualities_id_fk" FOREIGN KEY ("quality_id") REFERENCES "public"."item_qualities"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "character_weapons" ADD CONSTRAINT "character_weapons_character_id_characters_id_fk" FOREIGN KEY ("character_id") REFERENCES "public"."characters"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "character_weapons" ADD CONSTRAINT "character_weapons_weapon_id_weapons_id_fk" FOREIGN KEY ("weapon_id") REFERENCES "public"."weapons"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "characters" ADD CONSTRAINT "characters_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "characters" ADD CONSTRAINT "characters_race_id_races_id_fk" FOREIGN KEY ("race_id") REFERENCES "public"."races"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "characters" ADD CONSTRAINT "characters_tier_id_tiers_id_fk" FOREIGN KEY ("tier_id") REFERENCES "public"."tiers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cult_blessings" ADD CONSTRAINT "cult_blessings_cult_id_cults_id_fk" FOREIGN KEY ("cult_id") REFERENCES "public"."cults"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cult_blessings" ADD CONSTRAINT "cult_blessings_blessing_id_blessings_id_fk" FOREIGN KEY ("blessing_id") REFERENCES "public"."blessings"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cults" ADD CONSTRAINT "cults_blessing_specialization_id_talent_specializations_id_fk" FOREIGN KEY ("blessing_specialization_id") REFERENCES "public"."talent_specializations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cults" ADD CONSTRAINT "cults_invocation_specialization_id_talent_specializations_id_fk" FOREIGN KEY ("invocation_specialization_id") REFERENCES "public"."talent_specializations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lores" ADD CONSTRAINT "lores_specialization_id_talent_specializations_id_fk" FOREIGN KEY ("specialization_id") REFERENCES "public"."talent_specializations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lores" ADD CONSTRAINT "lores_wind_specialization_id_ability_specializations_id_fk" FOREIGN KEY ("wind_specialization_id") REFERENCES "public"."ability_specializations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "miracles" ADD CONSTRAINT "miracles_cult_id_cults_id_fk" FOREIGN KEY ("cult_id") REFERENCES "public"."cults"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "race_abilities" ADD CONSTRAINT "race_abilities_race_id_races_id_fk" FOREIGN KEY ("race_id") REFERENCES "public"."races"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "race_abilities" ADD CONSTRAINT "race_abilities_specialization_id_ability_specializations_id_fk" FOREIGN KEY ("specialization_id") REFERENCES "public"."ability_specializations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "race_characteristics" ADD CONSTRAINT "race_characteristics_race_id_races_id_fk" FOREIGN KEY ("race_id") REFERENCES "public"."races"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "race_characteristics" ADD CONSTRAINT "race_characteristics_characteristic_id_characteristics_id_fk" FOREIGN KEY ("characteristic_id") REFERENCES "public"."characteristics"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "race_random_talents" ADD CONSTRAINT "race_random_talents_race_id_races_id_fk" FOREIGN KEY ("race_id") REFERENCES "public"."races"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "race_talent_group_options" ADD CONSTRAINT "race_talent_group_options_race_talent_group_id_race_talent_groups_id_fk" FOREIGN KEY ("race_talent_group_id") REFERENCES "public"."race_talent_groups"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "race_talent_group_options" ADD CONSTRAINT "race_talent_group_options_specialization_id_talent_specializations_id_fk" FOREIGN KEY ("specialization_id") REFERENCES "public"."talent_specializations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "race_talent_groups" ADD CONSTRAINT "race_talent_groups_race_id_races_id_fk" FOREIGN KEY ("race_id") REFERENCES "public"."races"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "race_talents" ADD CONSTRAINT "race_talents_race_id_races_id_fk" FOREIGN KEY ("race_id") REFERENCES "public"."races"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "race_talents" ADD CONSTRAINT "race_talents_specialization_id_talent_specializations_id_fk" FOREIGN KEY ("specialization_id") REFERENCES "public"."talent_specializations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "spells" ADD CONSTRAINT "spells_lore_id_lores_id_fk" FOREIGN KEY ("lore_id") REFERENCES "public"."lores"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "talent_specializations" ADD CONSTRAINT "talent_specializations_talent_id_talents_id_fk" FOREIGN KEY ("talent_id") REFERENCES "public"."talents"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "talents" ADD CONSTRAINT "talents_max_characteristic_id_characteristics_id_fk" FOREIGN KEY ("max_characteristic_id") REFERENCES "public"."characteristics"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_roles" ADD CONSTRAINT "user_roles_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_roles" ADD CONSTRAINT "user_roles_role_id_roles_id_fk" FOREIGN KEY ("role_id") REFERENCES "public"."roles"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "weapon_qualities" ADD CONSTRAINT "weapon_qualities_weapon_id_weapons_id_fk" FOREIGN KEY ("weapon_id") REFERENCES "public"."weapons"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "weapon_qualities" ADD CONSTRAINT "weapon_qualities_quality_id_item_qualities_id_fk" FOREIGN KEY ("quality_id") REFERENCES "public"."item_qualities"("id") ON DELETE no action ON UPDATE no action;