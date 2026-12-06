import { existsSync } from "node:fs";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import { AppError } from "@/lib/errors";
import {
  SYSTEM_FIELD_IDS,
  createCustomField,
  createOption,
  type RadioFormField,
} from "@/lib/form-schema";
import {
  createEvent,
  openRegistration,
  publishEvent,
} from "@/services/event.service";
import { getEventForm, updateEventForm } from "@/services/form.service";
import {
  getPublicPublishedEventBySlug,
  listPublicPublishedEvents,
  submitPublicRegistration,
} from "@/services/registration.service";

function loadLocalEnv(): void {
  const envPath = path.resolve(process.cwd(), ".env");
  if (existsSync(envPath) && typeof process.loadEnvFile === "function") {
    process.loadEnvFile(envPath);
  }
}

loadLocalEnv();

const hasDevDatabase = Boolean(process.env.DATABASE_URL);

describe.skipIf(!hasDevDatabase)(
  "Phase 6 Runner Portal & Registration Integration Tests (Neon Dev DB)",
  () => {
    const suffix = String(Date.now());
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

    it("enforces DRAFT hiding, registration states, dynamic validation, phone leading zero, and duplicate/cancelled email rules", async () => {
      const slug = `phase6-reg-flow-${suffix}`;
      const event = await createEvent({
        title: "WAVE Phase 6 Social Run",
        slug,
        description: "5KM Social Run at ONUS Private Fitness",
        location: "ONUS Private Fitness, Da Nang",
        eventDate: "2027-11-20T05:30",
        capacity: 5,
        registrationOpenAt: "2026-01-01T09:00",
        registrationCloseAt: "2027-11-19T23:59",
      });
      createdEventIds.push(event.id);

      // Configure custom phone + radio fields
      const formLoaded = await getEventForm(event.id);
      const phoneField = createCustomField("phone", 2, {
        label: "Số điện thoại",
        required: true,
      });
      const opt5k = createOption("5KM");
      const distanceField: RadioFormField = {
        id: "fld_p6_distance",
        label: "Cự ly",
        type: "radio",
        required: true,
        isSystem: false,
        order: 3,
        options: [opt5k],
      };

      await updateEventForm(event.id, {
        expectedRevision: formLoaded.revision,
        formSchema: {
          version: 1,
          fields: [...formLoaded.formSchema.fields, phoneField, distanceField],
        },
      });

      // 1. DRAFT event is hidden publicly (404)
      expect(await getPublicPublishedEventBySlug(slug)).toBeNull();
      await expect(
        submitPublicRegistration(slug, {
          values: {
            full_name: "Draft Runner",
            email: "draft@test.local",
            [phoneField.id]: "0901234567",
            [distanceField.id]: opt5k.id,
          },
        }),
      ).rejects.toMatchObject({
        code: "EVENT_NOT_FOUND",
        status: 404,
      } satisfies Partial<AppError>);

      // 2. Publish (manual registration still disabled -> CLOSED)
      await publishEvent(event.id);
      const pubClosed = await getPublicPublishedEventBySlug(slug);
      expect(pubClosed).not.toBeNull();
      expect(pubClosed?.registrationAvailability).toBe("CLOSED");

      await expect(
        submitPublicRegistration(slug, {
          values: {
            full_name: "Closed Runner",
            email: "closed@test.local",
            [phoneField.id]: "0901234567",
            [distanceField.id]: opt5k.id,
          },
        }),
      ).rejects.toMatchObject({
        code: "REGISTRATION_CLOSED",
        status: 409,
      } satisfies Partial<AppError>);

      // 3. Open registration -> check NOT_OPEN / CLOSED by timestamp
      await openRegistration(event.id);
      await expect(
        submitPublicRegistration(
          slug,
          {
            values: {
              full_name: "Early Runner",
              email: "early@test.local",
              [phoneField.id]: "0901234567",
              [distanceField.id]: opt5k.id,
            },
          },
          new Date("2025-12-01T00:00:00.000Z"),
        ),
      ).rejects.toMatchObject({
        code: "REGISTRATION_NOT_OPEN",
        status: 409,
      } satisfies Partial<AppError>);

      // 4. Reject unknown keys and honeypot spam
      await expect(
        submitPublicRegistration(slug, {
          values: {
            full_name: "Spam Runner",
            email: "spam@test.local",
            [phoneField.id]: "0901234567",
            [distanceField.id]: opt5k.id,
            unknown_field: "hack",
          },
        }),
      ).rejects.toMatchObject({
        code: "VALIDATION_ERROR",
        status: 422,
      } satisfies Partial<AppError>);

      await expect(
        submitPublicRegistration(slug, {
          values: {
            full_name: "Bot Runner",
            email: "bot@test.local",
            [phoneField.id]: "0901234567",
            [distanceField.id]: opt5k.id,
          },
          website: "https://spam.example",
        }),
      ).rejects.toMatchObject({
        code: "VALIDATION_ERROR",
        status: 400,
      } satisfies Partial<AppError>);

      // 5. Valid registration persists cleanly in Neon DB
      const receipt = await submitPublicRegistration(slug, {
        values: {
          full_name: "  Nguyen Minh Wave  ",
          email: "  Runner.One@Test.Local ",
          [phoneField.id]: "0905123456",
          [distanceField.id]: opt5k.id,
        },
      });

      expect(receipt.fullName).toBe("Nguyen Minh Wave");
      expect(receipt.email).toBe("Runner.One@Test.Local");

      const savedRow = await db.registration.findUniqueOrThrow({
        where: { id: receipt.id },
      });
      expect(savedRow.normalizedEmail).toBe("runner.one@test.local");
      const savedAnswers = savedRow.answers as Record<string, unknown>;
      expect(savedAnswers[phoneField.id]).toBe("0905123456");
      expect(savedAnswers[distanceField.id]).toBe(opt5k.id);
      expect(savedAnswers[SYSTEM_FIELD_IDS.FULL_NAME]).toBeUndefined();
      expect(savedAnswers[SYSTEM_FIELD_IDS.EMAIL]).toBeUndefined();

      // 6. Duplicate normalized email blocked (409 DUPLICATE_REGISTRATION)
      await expect(
        submitPublicRegistration(slug, {
          values: {
            full_name: "Duplicate Person",
            email: "runner.one@test.local",
            [phoneField.id]: "0909999999",
            [distanceField.id]: opt5k.id,
          },
        }),
      ).rejects.toMatchObject({
        code: "DUPLICATE_REGISTRATION",
        status: 409,
      } satisfies Partial<AppError>);

      // 7. Cancelled registration frees slot count but still blocks same email in MVP
      await db.registration.update({
        where: { id: receipt.id },
        data: { status: "CANCELLED" },
      });

      const afterCancel = await getPublicPublishedEventBySlug(slug);
      expect(afterCancel?.registeredCount).toBe(0);
      expect(afterCancel?.remainingSlots).toBe(5);

      await expect(
        submitPublicRegistration(slug, {
          values: {
            full_name: "Re-register Attempt",
            email: "RUNNER.ONE@test.local",
            [phoneField.id]: "0905123456",
            [distanceField.id]: opt5k.id,
          },
        }),
      ).rejects.toMatchObject({
        code: "DUPLICATE_REGISTRATION",
        status: 409,
      } satisfies Partial<AppError>);

      // 8. Public list includes published event
      const pubList = await listPublicPublishedEvents();
      expect(pubList.upcoming.some((e) => e.slug === slug)).toBe(true);
    }, 25_000);

    it("prevents over-capacity under 10 concurrent registrations competing for 1 remaining slot", async () => {
      const slug = `phase6-concurrency-${suffix}`;
      const event = await createEvent({
        title: "WAVE Phase 6 Concurrency Test",
        slug,
        description: "Concurrency lock stress test",
        location: "ONUS Private Fitness, Da Nang",
        eventDate: "2027-12-20T05:30",
        capacity: 2,
        registrationOpenAt: "2026-01-01T09:00",
        registrationCloseAt: "2027-12-19T23:59",
      });
      createdEventIds.push(event.id);

      await publishEvent(event.id);
      await openRegistration(event.id);

      // Occupy 1 of 2 slots -> EXACTLY 1 slot remains!
      await submitPublicRegistration(slug, {
        values: {
          full_name: "Existing Runner",
          email: "existing-slot@test.local",
        },
      });

      // Fire 10 simultaneous registrations competing for the single last slot
      const racers = Array.from({ length: 10 }, (_, idx) =>
        submitPublicRegistration(slug, {
          values: {
            full_name: `Concurrent Runner ${idx + 1}`,
            email: `racer-${idx + 1}-${suffix}@test.local`,
          },
        }),
      );

      const results = await Promise.allSettled(racers);
      const succeeded = results.filter((r) => r.status === "fulfilled");
      const failed = results.filter((r) => r.status === "rejected");

      expect(succeeded).toHaveLength(1);
      expect(failed).toHaveLength(9);

      for (const item of failed) {
        expect((item as PromiseRejectedResult).reason).toMatchObject({
          code: "SOLD_OUT",
          status: 409,
        } satisfies Partial<AppError>);
      }

      // Database MUST contain strictly 2 CONFIRMED registrations (never exceeding capacity)
      const finalConfirmed = await db.registration.count({
        where: { eventId: event.id, status: "CONFIRMED" },
      });
      expect(finalConfirmed).toBe(2);

      const publicAfter = await getPublicPublishedEventBySlug(slug);
      expect(publicAfter?.remainingSlots).toBe(0);
      expect(publicAfter?.registrationAvailability).toBe("SOLD_OUT");
    }, 30_000);
  },
);

