ALTER TABLE "character_pets" DROP CONSTRAINT "character_pets_character_id_unique";--> statement-breakpoint
ALTER TABLE "character_pets" DROP CONSTRAINT "character_pets_species_check";--> statement-breakpoint
ALTER TABLE "character_pets" DROP CONSTRAINT "character_pets_color_check";--> statement-breakpoint
ALTER TABLE "character_pets" ADD COLUMN "slot" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "character_pets" ADD COLUMN "following" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "character_pets" ADD CONSTRAINT "character_pets_owner_slot" UNIQUE("character_id","slot");--> statement-breakpoint
ALTER TABLE "character_pets" ADD CONSTRAINT "character_pets_slot_check" CHECK ("character_pets"."slot" between 0 and 2);--> statement-breakpoint
ALTER TABLE "character_pets" ADD CONSTRAINT "character_pets_coat_check" CHECK ((
      ("character_pets"."species" = 'squirrel' and "character_pets"."color" in ('chestnut','cream','gray')) or
      ("character_pets"."species" = 'fox' and "character_pets"."color" in ('red','brown','silver','black')) or
      ("character_pets"."species", "character_pets"."color") in (('gecko','amber'),('collie','panda'),('frog','leaf'),('cat','ginger'))
    ));