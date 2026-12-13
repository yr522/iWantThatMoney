CREATE TABLE "character_art" (
	"character_id" uuid NOT NULL,
	"kind" text NOT NULL,
	"image" text NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "character_art_character_id_kind_pk" PRIMARY KEY("character_id","kind"),
	CONSTRAINT "character_art_kind_check" CHECK ("character_art"."kind" in ('portrait', 'cutIn'))
);
--> statement-breakpoint
ALTER TABLE "character_art" ADD CONSTRAINT "character_art_character_id_characters_id_fk" FOREIGN KEY ("character_id") REFERENCES "public"."characters"("id") ON DELETE no action ON UPDATE no action;