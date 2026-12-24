ALTER TABLE "characters" ALTER COLUMN "account_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "characters" ALTER COLUMN "nickname_key" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "characters" ADD COLUMN "deleted_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "characters" ADD COLUMN "former_account_id" uuid;--> statement-breakpoint
ALTER TABLE "characters" ADD CONSTRAINT "characters_former_account_id_accounts_id_fk" FOREIGN KEY ("former_account_id") REFERENCES "public"."accounts"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "characters" ADD CONSTRAINT "characters_deleted_check" CHECK (("characters"."deleted_at" is null) = ("characters"."account_id" is not null) and ("characters"."deleted_at" is null) = ("characters"."nickname_key" is not null));