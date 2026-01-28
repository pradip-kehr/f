CREATE TABLE "tenants" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text,
	"email" text,
	"phone" text,
	"address" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
CREATE UNIQUE INDEX ASYNC "email_unique_id" ON tenants ("email");

ALTER TABLE IF EXISTS tenants ADD COLUMN IF NOT EXISTS username Text;
ALTER TABLE IF EXISTS tenants ADD COLUMN IF NOT EXISTS group Text;
ALTER TABLE IF EXISTS tenants ADD COLUMN IF NOT EXISTS status Text DEFAULT 'active';
ALTER TABLE IF EXISTS tenants ADD COLUMN IF NOT EXISTS deleted_at timestamp;

CREATE TABLE "modules" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text,
	"label" text,
	"path" text,
	"parent" text,
	"dynamic_path" text,
	"status" text DEFAULT 'active',
	"deleted_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "permissions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"role_id" text,
	"module_id" text,
	"deleted_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "roles" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"role_name" text,
	"display_name" text,
	"status" text DEFAULT 'active',
	"deleted_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);

CREATE TABLE "forums" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"title" text,
	"post_description" text,
	"user_id" text,
	"course_id" text,
	"deleted_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);

CREATE TABLE "forum_replies" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"comment" text,
	"user_id" text,
	"forum_id" text,
	"deleted_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);

--> statement-breakpoint
CREATE UNIQUE INDEX ASYNC "slug_label_unique_id" ON "modules" ("slug","label");
CREATE UNIQUE INDEX ASYNC "role_module_unique" ON "permissions" ("role_id","module_id");
CREATE UNIQUE INDEX ASYNC "name_unique_id" ON "roles" ("role_name");


ALTER TABLE IF EXISTS permissions ADD COLUMN IF NOT EXISTS can_view boolean;
UPDATE permissions SET can_view = false WHERE can_view IS NULL; 

ALTER TABLE IF EXISTS permissions ADD COLUMN IF NOT EXISTS can_create boolean;
UPDATE permissions SET can_create = false WHERE can_create IS NULL;

ALTER TABLE IF EXISTS permissions ADD COLUMN IF NOT EXISTS can_update boolean;
UPDATE permissions SET can_update = false WHERE can_update IS NULL;

ALTER TABLE IF EXISTS permissions ADD COLUMN IF NOT EXISTS can_delete boolean;
UPDATE permissions SET can_delete = false WHERE can_delete IS NULL;
ALTER TABLE "roles" ADD COLUMN "description" text;
ALTER TABLE IF EXISTS roles ADD COLUMN IF NOT EXISTS description text;
UPDATE roles SET description = '' WHERE description IS NULL;
--Run this query after upload qa and stagong
ALTER TABLE IF EXISTS app_schema.nfc_tags_history  ADD COLUMN IF NOT EXISTS user_id UUID;
recreate users table for changes email varchar to text same as username 
