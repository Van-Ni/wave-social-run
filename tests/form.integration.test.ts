import { existsSync } from "node:fs";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import { AppError } from "@/lib/errors";
import {
  FORM_FIELD_TYPES,
  SYSTEM_FIELD_IDS,
  createCustomField,
  createOption,
  sortAndReindexFields,
  type CheckboxFormField,
  type FormSchema,
  type RadioFormField,
} from "@/lib/form-schema";
import {
  createEvent,
  duplicateEvent,
  openRegistration,
  publishEvent,
} from "@/services/event.service";
import { getEventForm, updateEventForm } from "@/services/form.service";

function loadLocalEnv(): void {
  const envPath = path.resolve(process.cwd(), ".env");
  if (existsSync(envPath) && typeof process.loadEnvFile === "function") {
    process.loadEnvFile(envPath);
  }
}

loadLocalEnv();

const hasDevDatabase = Boolean(process.env.DATABASE_URL);

describe.skipIf(!hasDevDatabase)(
  "Phase 5 Dynamic Form Builder Integration Tests (Neon Dev DB)",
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

    it("initializes default system fields on createEvent, saves/reloads all 9 types, and duplicates independently", async () => {
      const event = await createEvent({
        title: "WAVE Phase 5 Form Builder Test",
        slug: `phase5-form-test-${suffix}`,
        description: "Test dynamic form persistence",
        location: "ONUS Private Fitness, Da Nang",
        eventDate: "2027-07-20T05:30",
        capacity: 40,
        registrationOpenAt: "2026-01-01T09:00",
        registrationCloseAt: "2027-07-19T23:59",
      });
      createdEventIds.push(event.id);

      const initial = await getEventForm(event.id);
      expect(initial.formSchema.version).toBe(1);
      expect(initial.formSchema.fields).toHaveLength(2);
      expect(initial.formSchema.fields.map((f) => f.id)).toEqual([
        SYSTEM_FIELD_IDS.FULL_NAME,
        SYSTEM_FIELD_IDS.EMAIL,
      ]);
      expect(initial.integrity.hasRegistrations).toBe(false);

      // Build form with all 9 field types
      const customFields = FORM_FIELD_TYPES.map((type, index) =>
        createCustomField(type, index + 2, {
          label: `Field ${type}`,
          required: type === "phone",
        }),
      );

      const updated = await updateEventForm(event.id, {
        expectedRevision: initial.revision,
        formSchema: {
          version: 1,
          fields: [...initial.formSchema.fields, ...customFields],
        },
      });

      expect(updated.formSchema.fields).toHaveLength(11);
      expect(updated.revision).not.toBe(initial.revision);

      // Reload from Neon DB and verify exact stable IDs persisted
      const reloaded = await getEventForm(event.id);
      expect(reloaded.formSchema.fields.map((f) => f.id)).toEqual(
        updated.formSchema.fields.map((f) => f.id),
      );

      // Duplicate Event copies full form_schema with zero registrations, editable independently
      const duplicate = await duplicateEvent(event.id);
      createdEventIds.push(duplicate.id);
      expect(duplicate.status).toBe("DRAFT");
      expect(duplicate.registrationEnabled).toBe(false);
      expect(duplicate.registeredCount).toBe(0);

      const dupForm = await getEventForm(duplicate.id);
      expect(dupForm.formSchema.fields.map((f) => f.id)).toEqual(
        reloaded.formSchema.fields.map((f) => f.id),
      );

      // Mutating duplicated event's form does NOT affect original event
      const extraField = createCustomField("text", 11, {
        label: "Duplicate Only Question",
      });
      await updateEventForm(duplicate.id, {
        expectedRevision: dupForm.revision,
        formSchema: {
          version: 1,
          fields: [...dupForm.formSchema.fields, extraField],
        },
      });

      const originalAfter = await getEventForm(event.id);
      expect(originalAfter.formSchema.fields).toHaveLength(11);
      const duplicateAfter = await getEventForm(duplicate.id);
      expect(duplicateAfter.formSchema.fields).toHaveLength(12);
    });

    it("enforces data integrity with real registrations and protects against concurrent form overwrites", async () => {
      const event = await createEvent({
        title: "WAVE Phase 5 Integrity Test",
        slug: `phase5-integrity-${suffix}`,
        location: "Da Nang",
        eventDate: "2027-08-20T05:30",
        capacity: 50,
        registrationOpenAt: "2026-01-01T09:00",
        registrationCloseAt: "2027-08-19T23:59",
      });
      createdEventIds.push(event.id);

      const loaded = await getEventForm(event.id);
      const phoneField = createCustomField("phone", 2, {
        label: "Số điện thoại",
        required: true,
      });
      const opt5k = createOption("5KM");
      const opt10k = createOption("10KM");
      const distanceField: RadioFormField = {
        id: "fld_distance_int",
        label: "Cự ly",
        type: "radio",
        required: false,
        isSystem: false,
        order: 3,
        options: [opt5k, opt10k],
      };
      const optCoffee = createOption("Coffee");
      const optStretch = createOption("Stretch");
      const interestsField: CheckboxFormField = {
        id: "fld_interests_int",
        label: "Sở thích",
        type: "checkbox",
        required: false,
        isSystem: false,
        order: 4,
        options: [optCoffee, optStretch],
      };

      const saved = await updateEventForm(event.id, {
        expectedRevision: loaded.revision,
        formSchema: {
          version: 1,
          fields: [
            ...loaded.formSchema.fields,
            phoneField,
            distanceField,
            interestsField,
          ],
        },
      });

      // Seed 2 registrations with answers (one answered distance/interests, one only answered phone)
      await db.registration.createMany({
        data: [
          {
            eventId: event.id,
            fullName: "Runner Alpha",
            email: "alpha@test.local",
            normalizedEmail: "alpha@test.local",
            status: "CONFIRMED",
            answers: {
              [phoneField.id]: "0901234567",
              [distanceField.id]: opt5k.id,
              [interestsField.id]: [optCoffee.id],
            },
          },
          {
            eventId: event.id,
            fullName: "Runner Beta",
            email: "beta@test.local",
            normalizedEmail: "beta@test.local",
            status: "CONFIRMED",
            answers: {
              [phoneField.id]: "0909876543",
            },
          },
        ],
      });

      const withData = await getEventForm(event.id);
      expect(withData.integrity.hasRegistrations).toBe(true);
      expect(withData.integrity.totalRegistrations).toBe(2);
      expect(withData.integrity.answeredCountsByField[phoneField.id]).toBe(2);
      expect(withData.integrity.answeredCountsByField[distanceField.id]).toBe(1);
      expect(withData.integrity.usedOptionIdsByField[distanceField.id]).toEqual([
        opt5k.id,
      ]);
      expect(withData.integrity.usedOptionIdsByField[interestsField.id]).toEqual([
        optCoffee.id,
      ]);

      // Block deleting answered field
      await expect(
        updateEventForm(event.id, {
          expectedRevision: withData.revision,
          formSchema: {
            version: 1,
            fields: withData.formSchema.fields.filter(
              (f) => f.id !== phoneField.id,
            ),
          },
        }),
      ).rejects.toMatchObject({
        code: "FORM_SCHEMA_CONFLICT",
        status: 409,
      } satisfies Partial<AppError>);

      // Block changing field type
      await expect(
        updateEventForm(event.id, {
          expectedRevision: withData.revision,
          formSchema: {
            version: 1,
            fields: withData.formSchema.fields.map((f) =>
              f.id === phoneField.id ? { ...f, type: "text" as const } : f,
            ),
          },
        }),
      ).rejects.toMatchObject({
        code: "FORM_SCHEMA_CONFLICT",
        status: 409,
      } satisfies Partial<AppError>);

      // Block deleting used option
      await expect(
        updateEventForm(event.id, {
          expectedRevision: withData.revision,
          formSchema: {
            version: 1,
            fields: withData.formSchema.fields.map((f) =>
              f.id === distanceField.id ? { ...f, options: [opt10k] } : f,
            ),
          },
        }),
      ).rejects.toMatchObject({
        code: "FORM_SCHEMA_CONFLICT",
        status: 409,
      } satisfies Partial<AppError>);

      // Block converting optional -> required when 1 runner did not answer
      await expect(
        updateEventForm(event.id, {
          expectedRevision: withData.revision,
          formSchema: {
            version: 1,
            fields: withData.formSchema.fields.map((f) =>
              f.id === distanceField.id ? { ...f, required: true } : f,
            ),
          },
        }),
      ).rejects.toMatchObject({
        code: "FORM_SCHEMA_CONFLICT",
        status: 409,
      } satisfies Partial<AppError>);

      // Block adding new required field
      const badNewRequired = createCustomField("text", 5, {
        label: "Club",
        required: true,
      });
      await expect(
        updateEventForm(event.id, {
          expectedRevision: withData.revision,
          formSchema: {
            version: 1,
            fields: [...withData.formSchema.fields, badNewRequired],
          },
        }),
      ).rejects.toMatchObject({
        code: "FORM_SCHEMA_CONFLICT",
        status: 409,
      } satisfies Partial<AppError>);

      // Allow safe changes: reorder + update description + add new optional field
      const newOptional = createCustomField("text", 5, {
        label: "Instagram",
        required: false,
      });
      const safeNextSchema: FormSchema = {
        version: 1,
        fields: sortAndReindexFields([
          ...withData.formSchema.fields.map((f) =>
            f.id === phoneField.id
              ? { ...f, description: "Updated helper text", order: 0 }
              : { ...f, order: f.order + 1 },
          ),
          { ...newOptional, order: 10 },
        ]),
      };

      // Concurrent form update test: two concurrent requests using the SAME expectedRevision
      const [resA, resB] = await Promise.allSettled([
        updateEventForm(event.id, {
          expectedRevision: saved.revision,
          formSchema: safeNextSchema,
        }),
        updateEventForm(event.id, {
          expectedRevision: saved.revision,
          formSchema: safeNextSchema,
        }),
      ]);

      const fulfilled = [resA, resB].filter((r) => r.status === "fulfilled");
      const rejected = [resA, resB].filter((r) => r.status === "rejected");
      expect(fulfilled).toHaveLength(1);
      expect(rejected).toHaveLength(1);
      expect((rejected[0] as PromiseRejectedResult).reason).toMatchObject({
        code: "FORM_VERSION_CONFLICT",
        status: 409,
      } satisfies Partial<AppError>);

      // Existing runner answers remain 100% intact in PostgreSQL
      const preserved = await db.registration.findMany({
        where: { eventId: event.id },
        orderBy: { email: "asc" },
      });
      expect(preserved).toHaveLength(2);
      expect(
        (preserved[0]!.answers as Record<string, unknown>)[phoneField.id],
      ).toBe("0901234567");
    }, 20_000);

    it("blocks publishEvent and openRegistration when stored form_schema is invalid", async () => {
      const event = await createEvent({
        title: "WAVE Phase 5 Publish Guard Test",
        slug: `phase5-publish-guard-${suffix}`,
        location: "Da Nang",
        eventDate: "2027-09-20T05:30",
        capacity: 30,
        registrationOpenAt: "2026-01-01T09:00",
        registrationCloseAt: "2027-09-19T23:59",
      });
      createdEventIds.push(event.id);

      // Corrupt form_schema directly in DB (missing system fields)
      await db.event.update({
        where: { id: event.id },
        data: {
          formSchema: { version: 1, fields: [] },
        },
      });

      await expect(publishEvent(event.id)).rejects.toMatchObject({
        code: "INVALID_FORM_SCHEMA",
        status: 400,
      } satisfies Partial<AppError>);

      // Repair via valid form save -> publish & open registration succeed
      const current = await db.event.findUniqueOrThrow({
        where: { id: event.id },
      });
      await updateEventForm(event.id, {
        expectedRevision: current.updatedAt.toISOString(),
        formSchema: {
          version: 1,
          fields: [
            {
              id: SYSTEM_FIELD_IDS.FULL_NAME,
              label: "Họ và tên",
              type: "text",
              required: true,
              isSystem: true,
              order: 0,
            },
            {
              id: SYSTEM_FIELD_IDS.EMAIL,
              label: "Email",
              type: "email",
              required: true,
              isSystem: true,
              order: 1,
            },
          ],
        },
      });

      const published = await publishEvent(event.id);
      expect(published.status).toBe("PUBLISHED");

      const opened = await openRegistration(event.id);
      expect(opened.registrationEnabled).toBe(true);
    });
  },
);

