ALTER TABLE "character_pets" ADD COLUMN "temperament" text DEFAULT (array['cuddly','foodie','timid','genius'])[1 + floor(random() * 4)::int] NOT NULL;--> statement-breakpoint
ALTER TABLE "character_pets" ADD COLUMN "stroked_at" timestamp with time zone;--> statement-breakpoint
-- Apart from adding it, so pets there now stay null (may be stroked at once) and only later ones start their two hours.
ALTER TABLE "character_pets" ALTER COLUMN "stroked_at" SET DEFAULT now();--> statement-breakpoint
ALTER TABLE "character_pets" ADD CONSTRAINT "character_pets_temperament_check" CHECK ("character_pets"."temperament" in ('cuddly','foodie','timid','genius'));