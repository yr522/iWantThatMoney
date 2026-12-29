CREATE TABLE "earned_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"character_id" uuid NOT NULL,
	"payload" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "economy_commands" (
	"character_id" uuid NOT NULL,
	"command_key" uuid NOT NULL,
	"input" jsonb NOT NULL,
	"result" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "economy_commands_character_id_command_key_pk" PRIMARY KEY("character_id","command_key")
);
--> statement-breakpoint
CREATE TABLE "economy_origin" (
	"id" integer PRIMARY KEY NOT NULL,
	"inherited" boolean NOT NULL
);
--> statement-breakpoint
CREATE TABLE "gear_custody" (
	"item_id" text PRIMARY KEY NOT NULL,
	"character_id" uuid NOT NULL,
	"letter_id" uuid,
	"slot" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ledger" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"character_id" uuid NOT NULL,
	"letter_id" uuid,
	"reason" text NOT NULL,
	"reference" text NOT NULL,
	"delta" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "settlements" (
	"character_id" uuid NOT NULL,
	"source" text NOT NULL,
	"through" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "settlements_character_id_source_pk" PRIMARY KEY("character_id","source"),
	CONSTRAINT "positive_cursor" CHECK ("settlements"."through" > 0)
);
--> statement-breakpoint
ALTER TABLE "earned_events" ADD CONSTRAINT "earned_events_character_id_characters_id_fk" FOREIGN KEY ("character_id") REFERENCES "public"."characters"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "economy_commands" ADD CONSTRAINT "economy_commands_character_id_characters_id_fk" FOREIGN KEY ("character_id") REFERENCES "public"."characters"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "gear_custody" ADD CONSTRAINT "gear_custody_character_id_characters_id_fk" FOREIGN KEY ("character_id") REFERENCES "public"."characters"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "gear_custody" ADD CONSTRAINT "gear_custody_letter_id_letters_id_fk" FOREIGN KEY ("letter_id") REFERENCES "public"."letters"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ledger" ADD CONSTRAINT "ledger_character_id_characters_id_fk" FOREIGN KEY ("character_id") REFERENCES "public"."characters"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ledger" ADD CONSTRAINT "ledger_letter_id_letters_id_fk" FOREIGN KEY ("letter_id") REFERENCES "public"."letters"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "settlements" ADD CONSTRAINT "settlements_character_id_characters_id_fk" FOREIGN KEY ("character_id") REFERENCES "public"."characters"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "earned_owner_idx" ON "earned_events" USING btree ("character_id","created_at");--> statement-breakpoint
CREATE INDEX "gear_owner_idx" ON "gear_custody" USING btree ("character_id");--> statement-breakpoint
CREATE INDEX "ledger_character_idx" ON "ledger" USING btree ("character_id","created_at");