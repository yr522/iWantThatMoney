CREATE TABLE "farm_plots" (
	"plot_index" integer PRIMARY KEY NOT NULL,
	"owner_id" uuid,
	"purchased_at" timestamp with time zone,
	"last_owner_action_at" timestamp with time zone,
	"warn3_sent_at" timestamp with time zone,
	"warn1_sent_at" timestamp with time zone,
	CONSTRAINT "farm_plots_index_check" CHECK ("farm_plots"."plot_index" between 0 and 23)
);
--> statement-breakpoint
CREATE TABLE "farm_tiles" (
	"plot_index" integer NOT NULL,
	"tile_index" integer NOT NULL,
	"tilled" boolean DEFAULT false NOT NULL,
	"grade" integer DEFAULT 0 NOT NULL,
	"fail_count" integer DEFAULT 0 NOT NULL,
	"crop_id" text,
	"planted_at" timestamp with time zone,
	"last_watered_at" timestamp with time zone,
	"water_count" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "farm_tiles_plot_index_tile_index_pk" PRIMARY KEY("plot_index","tile_index"),
	CONSTRAINT "farm_tiles_index_check" CHECK ("farm_tiles"."tile_index" between 0 and 3),
	CONSTRAINT "farm_tiles_grade_check" CHECK ("farm_tiles"."grade" between 0 and 4),
	CONSTRAINT "farm_tiles_counts_check" CHECK ("farm_tiles"."fail_count" >= 0 and "farm_tiles"."water_count" >= 0)
);
--> statement-breakpoint
ALTER TABLE "farm_plots" ADD CONSTRAINT "farm_plots_owner_id_characters_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."characters"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "farm_tiles" ADD CONSTRAINT "farm_tiles_plot_index_farm_plots_plot_index_fk" FOREIGN KEY ("plot_index") REFERENCES "public"."farm_plots"("plot_index") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "farm_plots_owner_idx" ON "farm_plots" USING btree ("owner_id");--> statement-breakpoint
CREATE INDEX "farm_plots_last_action_idx" ON "farm_plots" USING btree ("last_owner_action_at");