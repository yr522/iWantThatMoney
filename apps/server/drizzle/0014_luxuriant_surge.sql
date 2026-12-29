CREATE TABLE "character_pets" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"character_id" uuid NOT NULL,
	"species" text NOT NULL,
	"color" text NOT NULL,
	"name" text NOT NULL,
	"tamed_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "character_pets_character_id_unique" UNIQUE("character_id"),
	CONSTRAINT "character_pets_species_check" CHECK ("character_pets"."species" in ('squirrel')),
	CONSTRAINT "character_pets_color_check" CHECK ("character_pets"."color" in ('chestnut', 'cream', 'gray')),
	CONSTRAINT "character_pets_name_check" CHECK (char_length("character_pets"."name") between 1 and 12)
);
--> statement-breakpoint
ALTER TABLE "character_pets" ADD CONSTRAINT "character_pets_character_id_characters_id_fk" FOREIGN KEY ("character_id") REFERENCES "public"."characters"("id") ON DELETE cascade ON UPDATE no action;