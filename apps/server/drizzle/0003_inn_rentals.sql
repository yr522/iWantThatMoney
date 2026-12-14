CREATE TABLE "inn_rentals" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"room" integer NOT NULL,
	"character_id" uuid NOT NULL,
	"day" date NOT NULL,
	"starts_at" timestamp with time zone NOT NULL,
	"ends_at" timestamp with time zone NOT NULL,
	CONSTRAINT "inn_rentals_daily_unique" UNIQUE("character_id","day"),
	CONSTRAINT "inn_rentals_room_check" CHECK ("inn_rentals"."room" > 0),
	CONSTRAINT "inn_rentals_time_check" CHECK ("inn_rentals"."ends_at" > "inn_rentals"."starts_at")
);
--> statement-breakpoint
ALTER TABLE "inn_rentals" ADD CONSTRAINT "inn_rentals_character_id_characters_id_fk" FOREIGN KEY ("character_id") REFERENCES "public"."characters"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "inn_rentals_ends_idx" ON "inn_rentals" USING btree ("ends_at");