import { existsSync } from "node:fs";
import path from "node:path";
import ExcelJS from "exceljs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import { AppError } from "@/lib/errors";
import {
  createCustomField,
  createOption,
  type CheckboxFormField,
  type RadioFormField,
} from "@/lib/form-schema";
import {
  closeRegistration,
  createEvent,
  openRegistration,
  publishEvent,
} from "@/services/event.service";
import { getEventForm, updateEventForm } from "@/services/form.service";
import {
  cancelAdminRegistration,
  exportAdminEventRegistrationsExcel,
  getAdminEventStats,
  getAdminRegistrationById,
  listAdminEventRegistrations,
  setAdminRegistrationCheckIn,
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
  "Phase 7 Runner Management, Statistics, Cancellation & Excel Export Integration Tests (Neon Dev DB)",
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

    it("supports dynamic table search, status & JSONB answer filtering, pagination, detail IDOR guard, stats, soft-cancel rules, and full Excel export", async () => {
      const slug = `phase7-runners-${suffix}`;
      const event = await createEvent({
        title: "WAVE Phase 7 Social Run",
        slug,
        description: "Test runner management and Excel export",
        location: "ONUS Private Fitness, Da Nang",
        eventDate: "2027-12-20T05:30",
        capacity: 3,
        registrationOpenAt: "2026-01-01T08:00",
        registrationCloseAt: "2027-12-19T23:59",
      });
      createdEventIds.push(event.id);

      // Second event to verify cross-event IDOR protection
      const otherEvent = await createEvent({
        title: "WAVE Phase 7 Other Event",
        slug: `phase7-other-${suffix}`,
        description: "IDOR guard target",
        location: "Da Nang",
        eventDate: "2027-12-25T05:30",
        capacity: 10,
        registrationOpenAt: "2026-01-01T08:00",
        registrationCloseAt: "2027-12-24T23:59",
      });
      createdEventIds.push(otherEvent.id);

      // Configure custom dynamic form fields
      const loadedForm = await getEventForm(event.id);
      const phoneField = createCustomField("phone", 2, {
        label: "Số điện thoại",
        required: true,
      });
      const opt5k = createOption("5KM");
      const opt10k = createOption("10KM");
      const distanceField: RadioFormField = {
        id: "fld_p7_distance",
        label: "Cự ly",
        type: "radio",
        required: true,
        isSystem: false,
        order: 3,
        options: [opt5k, opt10k],
      };
      const optStretch = createOption("Giãn cơ");
      const optCoffee = createOption("Cà phê");
      const activityField: CheckboxFormField = {
        id: "fld_p7_activities",
        label: "Hoạt động",
        type: "checkbox",
        required: false,
        isSystem: false,
        order: 4,
        options: [optStretch, optCoffee],
      };
      const noteField = createCustomField("text", 5, {
        label: "Ghi chú",
        required: false,
      });

      await updateEventForm(event.id, {
        expectedRevision: loadedForm.revision,
        formSchema: {
          version: 1,
          fields: [
            ...loadedForm.formSchema.fields,
            phoneField,
            distanceField,
            activityField,
            noteField,
          ],
        },
      });

      await publishEvent(event.id);
      await openRegistration(event.id);

      // Register 3 runners (reaches SOLD_OUT)
      const r1 = await submitPublicRegistration(slug, {
        values: {
          full_name: "Nguyễn Minh Anh",
          email: `minhanh.${suffix}@wave.test`,
          [phoneField.id]: "0901234567",
          [distanceField.id]: opt5k.id,
          [activityField.id]: [optStretch.id, optCoffee.id],
          [noteField.id]: "=HYPERLINK(\"http://evil.test\")",
        },
      });

      const r2 = await submitPublicRegistration(slug, {
        values: {
          full_name: "Trần Quốc Bảo",
          email: `quocbao.${suffix}@wave.test`,
          [phoneField.id]: "0987654321",
          [distanceField.id]: opt10k.id,
          [activityField.id]: [optCoffee.id],
          [noteField.id]: "Chạy nhóm pace 6 tại Đà Nẵng",
        },
      });

      const r3 = await submitPublicRegistration(slug, {
        values: {
          full_name: "Lê Thảo Vy",
          email: `thaovy.${suffix}@wave.test`,
          [phoneField.id]: "0912000111",
          [distanceField.id]: opt5k.id,
          [activityField.id]: [optStretch.id],
          [noteField.id]: "Hẹn gặp ở ONUS",
        },
      });

      // 1. Search by fullName and email
      const searchByName = await listAdminEventRegistrations(event.id, {
        search: "minh anh",
      });
      expect(searchByName.items).toHaveLength(1);
      expect(searchByName.items[0]?.id).toBe(r1.id);

      const searchByEmail = await listAdminEventRegistrations(event.id, {
        search: `quocbao.${suffix}`,
      });
      expect(searchByEmail.items).toHaveLength(1);
      expect(searchByEmail.items[0]?.id).toBe(r2.id);

      // 2. Dynamic JSONB answer filters (radio, checkbox, text)
      const filterRadio = await listAdminEventRegistrations(event.id, {
        answerFilters: { [distanceField.id]: opt5k.id },
      });
      expect(filterRadio.meta.total).toBe(2);

      const filterCheckbox = await listAdminEventRegistrations(event.id, {
        answerFilters: { [activityField.id]: optCoffee.id },
      });
      expect(filterCheckbox.meta.total).toBe(2);

      const filterText = await listAdminEventRegistrations(event.id, {
        answerFilters: { [noteField.id]: "onus" },
      });
      expect(filterText.meta.total).toBe(1);
      expect(filterText.items[0]?.id).toBe(r3.id);

      // 3. Sorting + Server-side pagination + STT numbering
      const page1 = await listAdminEventRegistrations(event.id, {
        sortBy: "fullName",
        sortOrder: "asc",
        page: 1,
        pageSize: 2,
      });
      expect(page1.items).toHaveLength(2);
      expect(page1.meta).toEqual({
        page: 1,
        pageSize: 2,
        total: 3,
        totalPages: 2,
      });
      expect(page1.items.map((i) => i.rowNumber)).toEqual([1, 2]);

      const page2 = await listAdminEventRegistrations(event.id, {
        sortBy: "fullName",
        sortOrder: "asc",
        page: 2,
        pageSize: 2,
      });
      expect(page2.items).toHaveLength(1);
      expect(page2.items[0]?.rowNumber).toBe(3);

      // 4. Registration detail & IDOR protection
      const detail = await getAdminRegistrationById(event.id, r1.id);
      expect(detail.fullName).toBe("Nguyễn Minh Anh");
      expect(
        detail.fieldAnswers.find((f) => f.fieldId === activityField.id)
          ?.displayValue,
      ).toBe("Giãn cơ, Cà phê");

      await expect(
        getAdminRegistrationById(otherEvent.id, r1.id),
      ).rejects.toMatchObject({
        code: "REGISTRATION_NOT_FOUND",
        status: 404,
      } satisfies Partial<AppError>);

      // 5. Event statistics (daily + categorical)
      const statsBeforeCancel = await getAdminEventStats(event.id);
      expect(statsBeforeCancel.confirmedCount).toBe(3);
      expect(statsBeforeCancel.remainingSlots).toBe(0);
      expect(statsBeforeCancel.registrationAvailability).toBe("SOLD_OUT");
      expect(statsBeforeCancel.registrationsByDate.length).toBeGreaterThanOrEqual(1);
      const distanceStat = statsBeforeCancel.categoricalStats.find(
        (s) => s.fieldId === distanceField.id,
      );
      expect(distanceStat?.answeredCount).toBe(3);
      expect(
        distanceStat?.options.find((o) => o.optionId === opt5k.id)?.count,
      ).toBe(2);
      expect(
        distanceStat?.options.find((o) => o.optionId === opt10k.id)?.count,
      ).toBe(1);

      // 5b. Race-day Admin Check-in flow: tick, filter, IDOR guard, untick, and cancel guard
      const checkInR1 = await setAdminRegistrationCheckIn(
        event.id,
        r1.id,
        true,
      );
      expect(checkInR1.registration.checkedIn).toBe(true);
      expect(checkInR1.registration.checkedInAt).toBeTruthy();
      expect(checkInR1.event.checkedInCount).toBe(1);

      const checkedInList = await listAdminEventRegistrations(event.id, {
        status: "CONFIRMED",
        checkIn: "CHECKED_IN",
      });
      expect(checkedInList.meta.total).toBe(1);
      expect(checkedInList.items[0]?.id).toBe(r1.id);

      const notCheckedInList = await listAdminEventRegistrations(event.id, {
        status: "CONFIRMED",
        checkIn: "NOT_CHECKED_IN",
      });
      expect(notCheckedInList.meta.total).toBe(2);

      // Cross-event check-in IDOR guard
      await expect(
        setAdminRegistrationCheckIn(otherEvent.id, r1.id, true),
      ).rejects.toMatchObject({
        code: "REGISTRATION_NOT_FOUND",
        status: 404,
      } satisfies Partial<AppError>);

      // Untick check-in cleanly resets timestamp & counter
      const uncheckR1 = await setAdminRegistrationCheckIn(
        event.id,
        r1.id,
        false,
      );
      expect(uncheckR1.registration.checkedIn).toBe(false);
      expect(uncheckR1.registration.checkedInAt).toBeNull();
      expect(uncheckR1.event.checkedInCount).toBe(0);

      // Re-tick r1 before Excel export so export verifies checked-in status
      await setAdminRegistrationCheckIn(event.id, r1.id, true);

      // 6. Excel Export ignores pagination and preserves UTF-8, phone leading 0, multi-choice, formula protection
      const exportAll = await exportAdminEventRegistrationsExcel(event.id, {
        page: 1,
        pageSize: 1, // must be ignored by export!
        sortBy: "createdAt",
        sortOrder: "asc",
      });
      expect(exportAll.exportedCount).toBe(3);
      expect(exportAll.filename).toMatch(
        new RegExp(`^WAVE_${slug}_\\d{4}-\\d{2}-\\d{2}\\.xlsx$`),
      );

      const wb = new ExcelJS.Workbook();
      await wb.xlsx.load(
        exportAll.buffer as unknown as Parameters<typeof wb.xlsx.load>[0],
      );
      const ws = wb.getWorksheet("Danh sách Runner")!;
      expect(ws.rowCount).toBe(4); // 1 header + 3 runners
      expect(ws.getRow(2).getCell(2).value).toBe("Nguyễn Minh Anh");
      expect(ws.getRow(2).getCell(4).value).toBe("0901234567");
      expect(ws.getRow(2).getCell(6).value).toBe("Giãn cơ, Cà phê");
      expect(ws.getRow(2).getCell(7).value).toBe(
        "'=HYPERLINK(\"http://evil.test\")",
      );

      // Filtered Excel export respects active filters
      const exportFiltered = await exportAdminEventRegistrationsExcel(event.id, {
        answerFilters: { [distanceField.id]: opt10k.id },
      });
      expect(exportFiltered.exportedCount).toBe(1);

      // 7. Soft-cancel registration while open: updates remainingSlots, never deletes row
      const cancel1 = await cancelAdminRegistration(event.id, r3.id);
      expect(cancel1.registration.status).toBe("CANCELLED");
      expect(cancel1.event.confirmedCount).toBe(2);
      expect(cancel1.event.cancelledCount).toBe(1);
      expect(cancel1.event.remainingSlots).toBe(1);
      expect(cancel1.event.registrationAvailability).toBe("OPEN");

      // Double cancel is rejected cleanly
      await expect(
        cancelAdminRegistration(event.id, r3.id),
      ).rejects.toMatchObject({
        code: "REGISTRATION_ALREADY_CANCELLED",
        status: 409,
      } satisfies Partial<AppError>);

      // Cannot check in a cancelled runner
      await expect(
        setAdminRegistrationCheckIn(event.id, r3.id, true),
      ).rejects.toMatchObject({
        code: "REGISTRATION_CANCELLED",
        status: 409,
      } satisfies Partial<AppError>);

      // Cancelled record is still preserved in database (no hard delete)
      const cancelledRows = await listAdminEventRegistrations(event.id, {
        status: "CANCELLED",
      });
      expect(cancelledRows.meta.total).toBe(1);
      expect(cancelledRows.items[0]?.id).toBe(r3.id);

      // Cancelled email cannot re-register (Business Rule #4 & #23)
      await expect(
        submitPublicRegistration(slug, {
          values: {
            full_name: "Lê Thảo Vy",
            email: `THAOVY.${suffix}@wave.test`,
            [phoneField.id]: "0912000111",
            [distanceField.id]: opt5k.id,
          },
        }),
      ).rejects.toMatchObject({
        code: "DUPLICATE_REGISTRATION",
        status: 409,
      } satisfies Partial<AppError>);

      // 8. Cancelling when manually closed must NOT auto-reopen registration
      await closeRegistration(event.id);
      const cancelWhileClosed = await cancelAdminRegistration(event.id, r2.id);
      expect(cancelWhileClosed.event.confirmedCount).toBe(1);
      expect(cancelWhileClosed.event.remainingSlots).toBe(2);
      expect(cancelWhileClosed.event.registrationEnabled).toBe(false);
      expect(cancelWhileClosed.event.registrationAvailability).toBe("CLOSED");

      // 9. Re-opening manually lets registration become OPEN again
      await openRegistration(event.id);
      const cancelWhileOpen = await cancelAdminRegistration(event.id, r1.id);
      expect(cancelWhileOpen.event.confirmedCount).toBe(0);
      expect(cancelWhileOpen.event.remainingSlots).toBe(3);
      expect(cancelWhileOpen.event.registrationAvailability).toBe("OPEN");
    }, 30_000);
  },
);

