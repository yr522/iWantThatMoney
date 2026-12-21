CREATE TABLE "farm_actions" (
	"character_id" uuid NOT NULL,
	"action_id" uuid NOT NULL,
	"response" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "farm_actions_character_id_action_id_pk" PRIMARY KEY("character_id","action_id")
);
--> statement-breakpoint
ALTER TABLE "farm_actions" ADD CONSTRAINT "farm_actions_character_id_characters_id_fk" FOREIGN KEY ("character_id") REFERENCES "public"."characters"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "farm_actions_created_idx" ON "farm_actions" USING btree ("created_at");