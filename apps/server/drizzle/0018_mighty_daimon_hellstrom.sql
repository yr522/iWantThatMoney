ALTER TABLE "character_pets" DROP CONSTRAINT "character_pets_coat_check";--> statement-breakpoint
ALTER TABLE "character_pets" ADD CONSTRAINT "character_pets_coat_check" CHECK ((
      ("character_pets"."species" = 'squirrel' and "character_pets"."color" in ('chestnut','cream','gray')) or
      ("character_pets"."species" = 'hamster' and "character_pets"."color" in ('honey','pearl','smoke')) or
      ("character_pets"."species" = 'tanuki' and "character_pets"."color" in ('walnut','ash','snow')) or
      ("character_pets"."species" = 'corgi' and "character_pets"."color" = 'fawn') or
      ("character_pets"."species" = 'fox' and "character_pets"."color" in ('red','brown','silver','black')) or
      ("character_pets"."species", "character_pets"."color") in (('gecko','amber'),('collie','panda'),('frog','leaf'),('cat','ginger'))
    ));