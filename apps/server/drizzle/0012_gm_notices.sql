CREATE TABLE "gm_actions" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "gm_actions_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"actor" text NOT NULL,
	"action" text NOT NULL,
	"account_id" uuid,
	"target_account_id" uuid,
	"notice_no" integer,
	"request" jsonb,
	"response" jsonb,
	"request_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "gm_actions_request_unique" UNIQUE("account_id","request_id"),
	CONSTRAINT "gm_actions_actor_check" CHECK (("gm_actions"."actor" = 'gm' and "gm_actions"."account_id" is not null and "gm_actions"."request_id" is not null) or ("gm_actions"."actor" = 'operator' and "gm_actions"."target_account_id" is not null))
);
--> statement-breakpoint
CREATE TABLE "notices" (
	"no" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "notices_no_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"title" text NOT NULL,
	"body" text NOT NULL,
	"pinned" boolean DEFAULT false NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"author_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone,
	"removed_at" timestamp with time zone
);
--> statement-breakpoint
ALTER TABLE "accounts" ADD COLUMN "role" text DEFAULT 'player' NOT NULL;--> statement-breakpoint
ALTER TABLE "gm_actions" ADD CONSTRAINT "gm_actions_account_id_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."accounts"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "gm_actions" ADD CONSTRAINT "gm_actions_target_account_id_accounts_id_fk" FOREIGN KEY ("target_account_id") REFERENCES "public"."accounts"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "gm_actions" ADD CONSTRAINT "gm_actions_notice_no_notices_no_fk" FOREIGN KEY ("notice_no") REFERENCES "public"."notices"("no") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notices" ADD CONSTRAINT "notices_author_id_accounts_id_fk" FOREIGN KEY ("author_id") REFERENCES "public"."accounts"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "accounts" ADD CONSTRAINT "accounts_role_check" CHECK ("accounts"."role" in ('player', 'gm'));