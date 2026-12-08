-- Hand-written (Drizzle can't express triggers): a character's ability/talent of a grouped
-- ability/talent needs a concrete specialization, not the generic "any" row (name NULL).
-- The code already avoids it at character creation; this guards the data too.
-- Same functions and triggers as the production database had before the migrations.
CREATE FUNCTION public.check_character_ability_spec() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
DECLARE
    v_ability text;
BEGIN
    SELECT a.name INTO v_ability
    FROM ability_specializations s
    JOIN abilities a ON a.id = s.ability_id
    WHERE s.id = NEW.specialization_id
      AND s.name IS NULL
      AND a."group";

    IF FOUND THEN
        RAISE EXCEPTION 'L''abilità "%" è di gruppo: il personaggio deve avere una specializzazione concreta, non "qualsiasi"', v_ability
            USING ERRCODE = 'check_violation';
    END IF;
    RETURN NEW;
END;
$$;
--> statement-breakpoint
CREATE FUNCTION public.check_character_talent_spec() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
DECLARE
    v_talent text;
BEGIN
    SELECT t.name INTO v_talent
    FROM talent_specializations s
    JOIN talents t ON t.id = s.talent_id
    WHERE s.id = NEW.specialization_id
      AND s.name IS NULL
      AND t."group";

    IF FOUND THEN
        RAISE EXCEPTION 'Il talento "%" è di gruppo: il personaggio deve avere una specializzazione concreta, non "qualsiasi"', v_talent
            USING ERRCODE = 'check_violation';
    END IF;
    RETURN NEW;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER character_abilities_no_any_spec BEFORE INSERT OR UPDATE OF specialization_id ON public.character_abilities FOR EACH ROW EXECUTE FUNCTION public.check_character_ability_spec();
--> statement-breakpoint
CREATE TRIGGER character_talent_no_any_spec BEFORE INSERT OR UPDATE OF specialization_id ON public.character_talent FOR EACH ROW EXECUTE FUNCTION public.check_character_talent_spec();
