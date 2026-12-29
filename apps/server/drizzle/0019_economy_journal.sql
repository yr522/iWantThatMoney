-- Preserve the private test database, but never promote its opening balances to a clean economy.
INSERT INTO economy_origin (id, inherited) SELECT 1, EXISTS (SELECT FROM characters);
--> statement-breakpoint
CREATE FUNCTION economy_stock(p jsonb) RETURNS jsonb LANGUAGE sql IMMUTABLE AS $$
  SELECT coalesce(jsonb_object_agg(asset, amount), '{}') FROM (
    SELECT key AS asset, value::numeric AS amount FROM jsonb_each_text(p)
      WHERE key IN ('gold','starShards','residualLight','enhanceStones','herbs','wheat','starBerries','honorPoints')
    UNION ALL
    SELECT stock.key, stock.value::numeric FROM unnest(ARRAY['foodStock','potionStock','lifeMaterials','papers']) section
      CROSS JOIN LATERAL jsonb_each_text(p->section) stock
    UNION ALL
    SELECT 'gear/' || (item->>'id'), 1 FROM jsonb_array_elements(p->'inventory') item
    UNION ALL
    SELECT 'gear/' || (item->>'id'), 1 FROM jsonb_each(p->'equippedGear') gear(slot,item) WHERE item->>'id' IS NOT NULL
    UNION ALL
    SELECT section || '/' || item, 1 FROM unnest(ARRAY['unlockedWeapons','unlockedOutfits','unlockedAccessories']) section
      CROSS JOIN LATERAL jsonb_array_elements_text(p->section) item
  ) stock WHERE amount <> 0
$$;
--> statement-breakpoint
CREATE FUNCTION journal_character() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  prior jsonb := '{}';
  current_stock jsonb := '{}';
  changes jsonb;
  cause text;
  ref text;
BEGIN
  IF TG_OP = 'UPDATE' THEN
    IF OLD.deleted_at IS NOT NULL OR (OLD.profile = NEW.profile AND NEW.deleted_at IS NULL) THEN RETURN NEW; END IF;
    prior := economy_stock(OLD.profile);
  END IF;
  IF NEW.deleted_at IS NULL THEN current_stock := economy_stock(NEW.profile); END IF;
  SELECT jsonb_object_agg(key, amount) INTO changes FROM (
    SELECT key, coalesce((current_stock->>key)::numeric,0) - coalesce((prior->>key)::numeric,0) AS amount
    FROM jsonb_object_keys(prior || current_stock) key
  ) d WHERE amount <> 0;
  IF changes IS NOT NULL THEN
    IF EXISTS (SELECT FROM jsonb_each_text(current_stock) WHERE value::numeric < 0 OR trunc(value::numeric) <> value::numeric)
      THEN RAISE EXCEPTION 'invalid economy balance'; END IF;
    cause := CASE WHEN NEW.deleted_at IS NOT NULL THEN 'delete' WHEN TG_OP = 'INSERT' THEN 'starter'
      ELSE coalesce(nullif(current_setting('game.reason',true),''), 'server') END;
    ref := coalesce(nullif(current_setting('game.reference',true),''), txid_current()::text);
    INSERT INTO ledger(character_id,reason,reference,delta) VALUES (NEW.id,cause,ref,changes);
  END IF;
  IF TG_OP = 'INSERT' OR NEW.deleted_at IS NOT NULL OR OLD.profile->'inventory' IS DISTINCT FROM NEW.profile->'inventory'
     OR OLD.profile->'equippedGear' IS DISTINCT FROM NEW.profile->'equippedGear' THEN
    DELETE FROM gear_custody WHERE character_id=NEW.id AND letter_id IS NULL;
    IF NEW.deleted_at IS NULL THEN
      INSERT INTO gear_custody(item_id,character_id,slot)
        SELECT item->>'id', NEW.id, 'bag' FROM jsonb_array_elements(NEW.profile->'inventory') item
        UNION ALL SELECT item->>'id', NEW.id, slot FROM jsonb_each(NEW.profile->'equippedGear') gear(slot,item)
        WHERE item->>'id' IS NOT NULL;
    END IF;
  END IF;
  IF NEW.deleted_at IS NOT NULL THEN
    UPDATE letters SET deleted_at=NEW.deleted_at, claimed_at=NEW.deleted_at
      WHERE recipient_id=NEW.id AND claimed_at IS NULL AND deleted_at IS NULL;
    DELETE FROM earned_events WHERE character_id=NEW.id;
  END IF;
  RETURN NEW;
END $$;
--> statement-breakpoint
CREATE FUNCTION journal_letter() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  movement jsonb;
  direction integer := CASE WHEN TG_OP='INSERT' THEN 1 ELSE -1 END;
BEGIN
  IF jsonb_array_length(NEW.items)=0 OR
     (TG_OP='UPDATE' AND (OLD.claimed_at IS NOT NULL OR NEW.claimed_at IS NULL)) THEN RETURN NEW; END IF;
  SELECT jsonb_object_agg(item->>'key',direction*(item->>'qty')::bigint) INTO movement FROM jsonb_array_elements(NEW.items) item;
  INSERT INTO ledger(character_id,letter_id,reason,reference,delta) VALUES
    (NEW.recipient_id,NEW.id,CASE WHEN direction=1 THEN 'mail_in' WHEN NEW.deleted_at IS NOT NULL THEN 'mail_discard' ELSE 'mail_out' END,NEW.id::text,movement);
  IF direction=1 THEN
    INSERT INTO gear_custody(item_id,character_id,letter_id,slot)
      SELECT item->'gear'->>'id',NEW.recipient_id,NEW.id,'letter' FROM jsonb_array_elements(NEW.items) item WHERE item->'gear'->>'id' IS NOT NULL;
  ELSE
    DELETE FROM gear_custody WHERE letter_id=NEW.id;
  END IF;
  RETURN NEW;
END $$;
--> statement-breakpoint
INSERT INTO ledger(character_id,reason,reference,delta)
  SELECT id,'private_opening',id::text,economy_stock(profile) FROM characters WHERE deleted_at IS NULL;
--> statement-breakpoint
INSERT INTO gear_custody(item_id,character_id,slot)
  SELECT item->>'id',id,'bag' FROM characters CROSS JOIN LATERAL jsonb_array_elements(profile->'inventory') item WHERE deleted_at IS NULL
  UNION ALL SELECT item->>'id',id,slot FROM characters CROSS JOIN LATERAL jsonb_each(profile->'equippedGear') gear(slot,item)
    WHERE deleted_at IS NULL AND item->>'id' IS NOT NULL;
--> statement-breakpoint
INSERT INTO ledger(character_id,letter_id,reason,reference,delta)
  SELECT recipient_id,l.id,'private_mail_opening',l.id::text,jsonb_object_agg(item->>'key',(item->>'qty')::bigint)
  FROM letters l JOIN characters c ON c.id=l.recipient_id CROSS JOIN LATERAL jsonb_array_elements(l.items) item
  WHERE c.deleted_at IS NULL AND l.deleted_at IS NULL AND l.claimed_at IS NULL GROUP BY l.id;
--> statement-breakpoint
INSERT INTO gear_custody(item_id,character_id,letter_id,slot)
  SELECT item->'gear'->>'id',recipient_id,l.id,'letter'
  FROM letters l JOIN characters c ON c.id=l.recipient_id CROSS JOIN LATERAL jsonb_array_elements(l.items) item
  WHERE c.deleted_at IS NULL AND l.deleted_at IS NULL AND l.claimed_at IS NULL AND item->'gear'->>'id' IS NOT NULL;
--> statement-breakpoint
CREATE TRIGGER journal_profile AFTER INSERT OR UPDATE OF profile, deleted_at ON characters
  FOR EACH ROW EXECUTE FUNCTION journal_character();
--> statement-breakpoint
CREATE TRIGGER journal_escrow AFTER INSERT OR UPDATE OF claimed_at ON letters
  FOR EACH ROW EXECUTE FUNCTION journal_letter();
--> statement-breakpoint
-- Read-only reconciliation. An empty result means balances and all open escrow match the journal.
CREATE VIEW economy_mismatch AS
WITH actual AS (
  SELECT c.id AS owner, NULL::uuid AS letter, s.key AS asset, s.value::numeric AS amount
    FROM characters c CROSS JOIN LATERAL jsonb_each_text(economy_stock(c.profile)) s WHERE c.deleted_at IS NULL
  UNION ALL
  SELECT recipient_id,l.id,item->>'key',(item->>'qty')::numeric
    FROM letters l JOIN characters c ON c.id=l.recipient_id CROSS JOIN LATERAL jsonb_array_elements(l.items) item
    WHERE l.claimed_at IS NULL AND l.deleted_at IS NULL AND c.deleted_at IS NULL
), differences AS (
  SELECT * FROM actual
  UNION ALL
  SELECT character_id,letter_id,s.key,-s.value::numeric FROM ledger CROSS JOIN LATERAL jsonb_each_text(delta) s
)
SELECT owner, letter, asset, sum(amount) AS difference FROM differences
GROUP BY owner, letter, asset HAVING sum(amount) <> 0;
