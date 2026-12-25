ALTER TABLE "characters" ADD COLUMN IF NOT EXISTS "class_reselect_pending" boolean DEFAULT false NOT NULL;--> statement-breakpoint
-- 2026-12-25 class line-up change: knight stays; mage = witch, healer = exorcist priest, archer (cupid) replaces the swordsman.
-- The class statements below are idempotent: running them again changes nothing.
-- A living character of a changed class may choose its class once more for free. One that already did carries classRemakeVersion >= 1.
UPDATE "characters" SET "class_reselect_pending" = true
WHERE "deleted_at" IS NULL
  AND "class_reselect_pending" = false
  AND "profile"->>'classId' IN ('mage', 'healer', 'swordsman')
  AND COALESCE(CASE WHEN jsonb_typeof("profile"->'classRemakeVersion') = 'number' THEN ("profile"->>'classRemakeVersion')::numeric END, 0) < 1;--> statement-breakpoint
-- The swordsman is gone: its characters (also deleted ones, which the operator can still look at) become cupids.
UPDATE "characters" SET "profile" = jsonb_set("profile", '{classId}', '"archer"')
WHERE "profile"->>'classId' = 'swordsman';--> statement-breakpoint
-- Bookmarked players saved as swordsmen, in the same order.
UPDATE "characters" SET "profile" = jsonb_set("profile", '{bookmarkedOcs}', (
  SELECT jsonb_agg(CASE WHEN e.b->>'classId' = 'swordsman' THEN jsonb_set(e.b, '{classId}', '"archer"') ELSE e.b END ORDER BY e.ord)
  FROM jsonb_array_elements("profile"->'bookmarkedOcs') WITH ORDINALITY AS e(b, ord)
))
WHERE jsonb_typeof("profile"->'bookmarkedOcs') = 'array'
  AND EXISTS (SELECT 1 FROM jsonb_array_elements("profile"->'bookmarkedOcs') AS m(b) WHERE m.b->>'classId' = 'swordsman');--> statement-breakpoint
-- Tabs opened before the update hold an old game; they must start play again (and so see the class choice) before saving.
UPDATE "characters" SET "active_play_id" = NULL WHERE "active_play_id" IS NOT NULL;
