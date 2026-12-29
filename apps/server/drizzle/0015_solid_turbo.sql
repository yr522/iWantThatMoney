ALTER TABLE "character_pets" ADD COLUMN "fullness" integer DEFAULT 80 NOT NULL;--> statement-breakpoint
ALTER TABLE "character_pets" ADD COLUMN "fullness_at" timestamp with time zone DEFAULT now() NOT NULL;--> statement-breakpoint
ALTER TABLE "character_pets" ADD COLUMN "bond_level" integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "character_pets" ADD COLUMN "bond_exp" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "character_pets" ADD COLUMN "rev" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "character_pets" ADD CONSTRAINT "character_pets_fullness_check" CHECK ("character_pets"."fullness" between 0 and 100);--> statement-breakpoint
ALTER TABLE "character_pets" ADD CONSTRAINT "character_pets_bond_level_check" CHECK ("character_pets"."bond_level" between 1 and 10);--> statement-breakpoint
ALTER TABLE "character_pets" ADD CONSTRAINT "character_pets_bond_exp_check" CHECK ("character_pets"."bond_exp" >= 0);--> statement-breakpoint
ALTER TABLE "character_pets" ADD CONSTRAINT "character_pets_rev_check" CHECK ("character_pets"."rev" >= 0);