-- AlterTable
ALTER TABLE "registrations" ADD COLUMN "checked_in_at" TIMESTAMPTZ(6);

-- CreateIndex
CREATE INDEX "registrations_event_id_checked_in_at_idx" ON "registrations"("event_id", "checked_in_at");

