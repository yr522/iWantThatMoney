CREATE TABLE "raid_records" (
	"character_id" uuid NOT NULL,
	"boss_id" text NOT NULL,
	"week" text NOT NULL,
	"clear_ms" integer NOT NULL,
	"achieved_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "raid_records_character_id_boss_id_week_pk" PRIMARY KEY("character_id","boss_id","week"),
	CONSTRAINT "raid_records_time_check" CHECK ("raid_records"."clear_ms" > 0)
);
--> statement-breakpoint
CREATE TABLE "reports" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"reporter_id" uuid NOT NULL,
	"target_id" uuid NOT NULL,
	"reason" text NOT NULL,
	"chats" jsonb NOT NULL,
	"day" date NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "reports_daily_unique" UNIQUE("reporter_id","target_id","day")
);
--> statement-breakpoint
ALTER TABLE "raid_records" ADD CONSTRAINT "raid_records_character_id_characters_id_fk" FOREIGN KEY ("character_id") REFERENCES "public"."characters"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reports" ADD CONSTRAINT "reports_reporter_id_characters_id_fk" FOREIGN KEY ("reporter_id") REFERENCES "public"."characters"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reports" ADD CONSTRAINT "reports_target_id_characters_id_fk" FOREIGN KEY ("target_id") REFERENCES "public"."characters"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "raid_records_rank_idx" ON "raid_records" USING btree ("boss_id","week","clear_ms");--> statement-breakpoint
CREATE INDEX "reports_created_idx" ON "reports" USING btree ("created_at" DESC NULLS LAST);