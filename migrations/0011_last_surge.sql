ALTER TABLE "notification_stats"
    ALTER COLUMN "count" DROP DEFAULT,
    ALTER COLUMN "count" SET DATA TYPE integer USING "count"::integer,
    ALTER COLUMN "count" SET DEFAULT 0;