import { existsSync } from "node:fs";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import { AppError } from "@/lib/errors";
import {
  archiveEvent,
  closeRegistration,
  createEvent,
  duplicateEvent,
  getAdminEventById,
  getPublicEventBySlug,
  listAdminEvents,
  openRegistration,
  publishEvent,
  unpublishEvent,
  updateEvent,
} from "@/services/event.service";

function loadLocalEnv(): void {
  const envPath = path.resolve(process.cwd(), ".env");
  if (existsSync(envPath) && typeof process.loadEnvFile === "function") {
    process.loadEnvFile(envPath);
  }
}

loadLocalEnv();

const hasDevDatabase = Boolean(process.env.DATABASE_URL);

describe.skipIf(!hasDevDatabase)(
  "Phase 4 Event Management Integration Tests (Development DB)",
  () => {
    const suffix = String(Date.now());
    const primarySlug = `phase4-test-run-${suffix}`;
    const expiredSlug = `phase4-expired-run-${suffix}`;
    const createdEventIds: string[] = [];

    beforeAll(() => {
      loadLocalEnv();
    });

    afterAll(async () => {
      if (createdEventIds.length > 0) {
        await db.registration
          .deleteMany({ where: { eventId: { in: createdEventIds } } })
          .catch(() => undefined);
        await db.event
          .deleteMany({ where: { id: { in: createdEventIds } } })
          .catch(() => undefined);
      }
      await db.$disconnect();
    });

    it("creates a DRAFT event with registration disabled, blocks duplicate slugs, and hides DRAFT from public", async () => {
      const created = await createEvent({
        title: "WAVE Phase 4 Test Run",
        slug: primarySlug,
        description: "Test 5KM Social Run at ONUS",
        location: "ONUS Private Fitness, Da Nang",
        eventDate: "2027-06-20T05:30",
        capacity: 50,
        registrationOpenAt: "2026-01-01T09:00",
        registrationCloseAt: "2027-06-19T23:59",
        bannerUrl: "/images/wave-hero-banner.jpg",
      });

      createdEventIds.push(created.id);
      expect(created.status).toBe("DRAFT");
      expect(created.registrationEnabled).toBe(false);
      expect(created.registrationAvailability).toBe("CLOSED");
      expect(created.remainingSlots).toBe(50);

      // Duplicate slug blocked with 409
      await expect(
        createEvent({
          title: "Duplicate Slug Run",
          slug: primarySlug,
          location: "Da Nang",
          eventDate: "2027-06-20T05:30",
          capacity: 30,
          registrationOpenAt: "2026-01-01T09:00",
          registrationCloseAt: "2027-06-19T23:59",
        }),
      ).rejects.toMatchObject({
        code: "DUPLICATE_SLUG",
        status: 409,
      } satisfies Partial<AppError>);

      // Public lookup returns blocked draft (HTTP 404 on public page)
      const pubDraft = await getPublicEventBySlug(primarySlug);
      expect(pubDraft.kind).toBe("draft");

      // Cannot open registration while DRAFT
      await expect(openRegistration(created.id)).rejects.toMatchObject({
        code: "EVENT_NOT_PUBLISHED",
        status: 409,
      } satisfies Partial<AppError>);
    });

    it("publishes without auto-opening registration, opens/closes registration, enforces capacity floor & slug lock", async () => {
      const eventId = createdEventIds[0]!;

      // Attach a custom form_schema and seed 2 CONFIRMED + 1 CANCELLED registration directly in dev DB
      await db.event.update({
        where: { id: eventId },
        data: {
          formSchema: [
            {
              id: "fld_phone",
              label: "Phone",
              type: "phone",
              required: true,
              order: 0,
            },
          ],
        },
      });
      await db.registration.createMany({
        data: [
          {
            eventId,
            fullName: "Runner One",
            email: "r1@test.local",
            normalizedEmail: "r1@test.local",
            status: "CONFIRMED",
          },
          {
            eventId,
            fullName: "Runner Two",
            email: "r2@test.local",
            normalizedEmail: "r2@test.local",
            status: "CONFIRMED",
          },
          {
            eventId,
            fullName: "Runner Cancelled",
            email: "r3@test.local",
            normalizedEmail: "r3@test.local",
            status: "CANCELLED",
          },
        ],
      });

      const published = await publishEvent(eventId);
      expect(published.status).toBe("PUBLISHED");
      expect(published.registrationEnabled).toBe(false);
      expect(published.registrationAvailability).toBe("CLOSED");
      expect(published.registeredCount).toBe(2);
      expect(published.remainingSlots).toBe(48);

      // Public lookup now returns safe public event
      const pubEvent = await getPublicEventBySlug(primarySlug);
      expect(pubEvent.kind).toBe("event");

      // Open registration -> becomes OPEN
      const opened = await openRegistration(eventId);
      expect(opened.registrationEnabled).toBe(true);
      expect(opened.registrationAvailability).toBe("OPEN");

      // Cannot reduce capacity below 2 CONFIRMED registrations
      await expect(
        updateEvent(eventId, {
          title: published.title,
          description: published.description,
          location: published.location,
          eventDate: "2027-06-20T05:30",
          capacity: 1,
          registrationOpenAt: "2026-01-01T09:00",
          registrationCloseAt: "2027-06-19T23:59",
          bannerUrl: published.bannerUrl,
        }),
      ).rejects.toMatchObject({
        code: "CAPACITY_CONFLICT",
        status: 409,
      } satisfies Partial<AppError>);

      // Cannot change slug once PUBLISHED
      await expect(
        updateEvent(eventId, {
          title: published.title,
          slug: `${primarySlug}-renamed`,
          description: published.description,
          location: published.location,
          eventDate: "2027-06-20T05:30",
          capacity: 40,
          registrationOpenAt: "2026-01-01T09:00",
          registrationCloseAt: "2027-06-19T23:59",
          bannerUrl: published.bannerUrl,
        }),
      ).rejects.toMatchObject({
        code: "SLUG_LOCKED",
        status: 409,
      } satisfies Partial<AppError>);

      // Valid edit preserves form_schema and registrations; capacity = 2 -> SOLD_OUT
      const edited = await updateEvent(eventId, {
        title: "WAVE Phase 4 Test Run Updated",
        description: published.description,
        location: published.location,
        eventDate: "2027-06-20T05:30",
        capacity: 2,
        registrationOpenAt: "2026-01-01T09:00",
        registrationCloseAt: "2027-06-19T23:59",
        bannerUrl: published.bannerUrl,
      });
      expect(edited.title).toBe("WAVE Phase 4 Test Run Updated");
      expect(edited.registrationAvailability).toBe("SOLD_OUT");
      expect(edited.remainingSlots).toBe(0);
      expect(Array.isArray(edited.formSchema)).toBe(true);
      expect((edited.formSchema as unknown[]).length).toBe(1);

      // Close registration manually -> CLOSED
      const closed = await closeRegistration(eventId);
      expect(closed.registrationEnabled).toBe(false);
      expect(closed.registrationAvailability).toBe("CLOSED");
    });

    it("duplicates event with form_schema, new slug, DRAFT, zero registrations, and blank schedule requiring new dates", async () => {
      const sourceId = createdEventIds[0]!;
      const copy = await duplicateEvent(sourceId);
      createdEventIds.push(copy.id);

      expect(copy.id).not.toBe(sourceId);
      expect(copy.slug).not.toBe(primarySlug);
      expect(copy.title).toContain("(Copy)");
      expect(copy.status).toBe("DRAFT");
      expect(copy.registrationEnabled).toBe(false);
      expect(copy.registeredCount).toBe(0);
      expect(copy.eventDate).toBeNull();
      expect(copy.registrationOpenAt).toBeNull();
      expect(copy.registrationCloseAt).toBeNull();
      expect(copy.hasIncompleteSchedule).toBe(true);
      expect(Array.isArray(copy.formSchema)).toBe(true);
      expect((copy.formSchema as unknown[]).length).toBe(1);

      // Cannot publish duplicate until new dates are set
      await expect(publishEvent(copy.id)).rejects.toMatchObject({
        code: "INCOMPLETE_EVENT_SCHEDULE",
        status: 400,
      } satisfies Partial<AppError>);
    });

    it("supports unpublish, archive (keeping data), search/filter listing, and blocks opening expired events", async () => {
      const eventId = createdEventIds[0]!;

      // Unpublish -> DRAFT + registration disabled, registrations preserved
      const unpublished = await unpublishEvent(eventId);
      expect(unpublished.status).toBe("DRAFT");
      expect(unpublished.registrationEnabled).toBe(false);
      expect(unpublished.registeredCount).toBe(2);

      // Re-publish then Archive -> ARCHIVED + registration disabled, data preserved
      await publishEvent(eventId);
      const archived = await archiveEvent(eventId);
      expect(archived.status).toBe("ARCHIVED");
      expect(archived.registrationEnabled).toBe(false);
      expect(archived.registeredCount).toBe(2);

      const reloaded = await getAdminEventById(eventId);
      expect(reloaded.status).toBe("ARCHIVED");

      // Search & status filter work accurately
      const listed = await listAdminEvents({
        search: "Phase 4 Test Run Updated",
        status: "ARCHIVED",
      });
      expect(listed.items.some((i) => i.id === eventId)).toBe(true);

      // Expired registration period cannot be opened manually
      const expired = await createEvent({
        title: "WAVE Expired Period Event",
        slug: expiredSlug,
        location: "Da Nang",
        eventDate: "2025-06-20T05:30",
        capacity: 50,
        registrationOpenAt: "2025-06-01T09:00",
        registrationCloseAt: "2025-06-19T23:59",
      });
      createdEventIds.push(expired.id);
      await publishEvent(expired.id);

      await expect(openRegistration(expired.id)).rejects.toMatchObject({
        code: "REGISTRATION_PERIOD_EXPIRED",
        status: 409,
      } satisfies Partial<AppError>);
    });
  },
);

