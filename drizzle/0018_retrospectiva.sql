CREATE TABLE "retrospectives" (
	"user_id" uuid NOT NULL,
	"year" smallint NOT NULL,
	"ranked_entry_ids" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"excluded_entry_ids" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "retrospectives_user_id_year_pk" PRIMARY KEY("user_id","year")
);
--> statement-breakpoint
ALTER TABLE "retrospectives" ADD CONSTRAINT "retrospectives_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;