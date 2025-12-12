CREATE TABLE "user_settings" (
	"user_id" text PRIMARY KEY NOT NULL,
	"notification_mode" text DEFAULT 'paused' NOT NULL,
	"scheduled_daily_push_time" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "user_settings_daily_push_time_check" CHECK ("user_settings"."notification_mode" != 'daily' OR "user_settings"."scheduled_daily_push_time" IS NOT NULL)
);
--> statement-breakpoint
ALTER TABLE "notification_channels" DROP CONSTRAINT "notification_channels_telegram_chat_id_check";--> statement-breakpoint
ALTER TABLE "user_settings" ADD CONSTRAINT "user_settings_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "notification_channels" ADD CONSTRAINT "notification_channels_telegram_chat_id_check" CHECK ("notification_channels"."type" != 'telegram' OR "notification_channels"."telegram_chat_id" IS NOT NULL);