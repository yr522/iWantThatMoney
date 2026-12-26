CREATE TABLE "ranch_animals" (
	"id" uuid PRIMARY KEY NOT NULL,
	"owner_id" uuid NOT NULL,
	"species" text NOT NULL,
	"name" text NOT NULL,
	"full_until" timestamp with time zone NOT NULL,
	"meals" integer NOT NULL,
	"grown" integer NOT NULL,
	"grown_at" timestamp with time zone NOT NULL,
	"need" integer NOT NULL,
	"harvests" integer NOT NULL,
	"cared" integer NOT NULL,
	"helpers" jsonb NOT NULL,
	"bought_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "ranch_animals_counts_check" CHECK ("ranch_animals"."meals" >= 0 and "ranch_animals"."grown" >= 0 and "ranch_animals"."need" > 0 and "ranch_animals"."harvests" >= 0 and "ranch_animals"."cared" between 0 and 3)
);
--> statement-breakpoint
CREATE TABLE "ranch_keepers" (
	"character_id" uuid PRIMARY KEY NOT NULL,
	"retired" integer DEFAULT 0 NOT NULL,
	"poured" integer DEFAULT 0 NOT NULL,
	"records" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"news" jsonb DEFAULT '[]'::jsonb NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ranch_world" (
	"id" integer PRIMARY KEY NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"at" timestamp with time zone NOT NULL,
	"paused_at" timestamp with time zone,
	"food" jsonb NOT NULL,
	CONSTRAINT "ranch_world_one_check" CHECK ("ranch_world"."id" = 1)
);
--> statement-breakpoint
ALTER TABLE "ranch_animals" ADD CONSTRAINT "ranch_animals_owner_id_characters_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."characters"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ranch_keepers" ADD CONSTRAINT "ranch_keepers_character_id_characters_id_fk" FOREIGN KEY ("character_id") REFERENCES "public"."characters"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "ranch_animals_owner_idx" ON "ranch_animals" USING btree ("owner_id");