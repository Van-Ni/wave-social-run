-- AlterTable
ALTER TABLE "events"
  ALTER COLUMN "event_date" DROP NOT NULL,
  ALTER COLUMN "registration_enabled" SET DEFAULT false,
  ALTER COLUMN "registration_open_at" DROP NOT NULL,
  ALTER COLUMN "registration_close_at" DROP NOT NULL;
