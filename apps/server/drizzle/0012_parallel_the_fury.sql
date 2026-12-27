ALTER TABLE "farm_tiles" DROP CONSTRAINT "farm_tiles_index_check";--> statement-breakpoint
ALTER TABLE "characters" ADD COLUMN "farm_water" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "farm_tiles" ADD COLUMN "till_progress" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
UPDATE "farm_tiles" SET "till_progress" = 5 WHERE "tilled" = true;--> statement-breakpoint
ALTER TABLE "characters" ADD CONSTRAINT "characters_farm_water_check" CHECK ("characters"."farm_water" >= 0 and "characters"."farm_water" <= 10);--> statement-breakpoint
ALTER TABLE "farm_tiles" ADD CONSTRAINT "farm_tiles_till_progress_check" CHECK ("farm_tiles"."till_progress" between 0 and 5);--> statement-breakpoint
ALTER TABLE "farm_tiles" ADD CONSTRAINT "farm_tiles_index_check" CHECK ("farm_tiles"."tile_index" between 0 and 8);