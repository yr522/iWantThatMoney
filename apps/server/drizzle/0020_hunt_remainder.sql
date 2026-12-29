ALTER TABLE "characters" ADD COLUMN "hunt_gold_micros" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
CREATE INDEX "economy_recent_idx" ON "economy_commands" USING btree ("character_id","created_at");--> statement-breakpoint
ALTER TABLE "characters" ADD CONSTRAINT "hunt_gold_fraction" CHECK ("characters"."hunt_gold_micros" between 0 and 999999);