import ExcelJS from "exceljs";
import { describe, expect, it } from "vitest";
import {
  buildRegistrationsExcelBuffer,
  buildRegistrationsExportFilename,
  formatDynamicAnswerDisplay,
  sanitizeSpreadsheetCell,
} from "@/lib/excel";
import {
  createCustomField,
  createOption,
  type CheckboxFormField,
  type RadioFormField,
} from "@/lib/form-schema";

import {
  listAdminRegistrationsQuerySchema,
  parseAdminRegistrationsSearchParams,
  toggleAdminCheckInSchema,
} from "@/lib/validations/registration.schema";

describe("Phase 7 Excel Export & Sanitization Unit Tests", () => {
  it("neutralizes spreadsheet formula injection triggers while preserving safe text and phone numbers", () => {
    expect(sanitizeSpreadsheetCell("=SUM(A1:A10)")).toBe("'=SUM(A1:A10)");
    expect(sanitizeSpreadsheetCell("+1+1")).toBe("'+1+1");
    expect(sanitizeSpreadsheetCell("-2*5")).toBe("'-2*5");
    expect(sanitizeSpreadsheetCell("@SUM(1,2)")).toBe("'@SUM(1,2)");
    expect(sanitizeSpreadsheetCell("\t=CMD()")).toBe("'\t=CMD()");
    expect(sanitizeSpreadsheetCell("\r+CMD()")).toBe("'\r+CMD()");
    expect(sanitizeSpreadsheetCell("  =HYPERLINK()")).toBe("'  =HYPERLINK()");

    expect(sanitizeSpreadsheetCell("Nguyễn Văn Ánh")).toBe("Nguyễn Văn Ánh");
    expect(sanitizeSpreadsheetCell("0901234567")).toBe("0901234567");
    expect(sanitizeSpreadsheetCell("")).toBe("");
  });

  it("formats export filename as WAVE_[event-slug]_[YYYY-MM-DD].xlsx in Asia/Ho_Chi_Minh timezone", () => {
    // 2026-12-06T18:30:00Z is 2026-12-07 01:30 in Asia/Ho_Chi_Minh (UTC+7)
    const utcEvening = new Date("2026-12-06T18:30:00.000Z");
    expect(
      buildRegistrationsExportFilename("wave-social-run-dec", utcEvening),
    ).toBe("WAVE_wave-social-run-dec_2026-12-07.xlsx");
  });

  it("resolves dynamic answers cleanly for phone, single choice, multiple choice, and numbers", () => {
    const opt5k = createOption("5KM Social Run");
    const optStretch = createOption("Giãn cơ sau chạy");
    const optCoffee = createOption("Cà phê sáng tại ONUS");

    const phoneField = createCustomField("phone", 2, { label: "Số điện thoại" });
    const distanceField: RadioFormField = {
      id: "fld_distance",
      label: "Cự ly",
      type: "radio",
      required: true,
      isSystem: false,
      order: 3,
      options: [opt5k],
    };
    const activitiesField: CheckboxFormField = {
      id: "fld_activities",
      label: "Hoạt động",
      type: "checkbox",
      required: false,
      isSystem: false,
      order: 4,
      options: [optStretch, optCoffee],
    };
    const ageField = createCustomField("number", 5, { label: "Tuổi" });

    expect(formatDynamicAnswerDisplay(phoneField, "0905123456")).toBe(
      "0905123456",
    );
    expect(formatDynamicAnswerDisplay(distanceField, opt5k.id)).toBe(
      "5KM Social Run",
    );
    expect(
      formatDynamicAnswerDisplay(activitiesField, [optStretch.id, optCoffee.id]),
    ).toBe("Giãn cơ sau chạy, Cà phê sáng tại ONUS");
    expect(formatDynamicAnswerDisplay(ageField, 28)).toBe("28");
    expect(formatDynamicAnswerDisplay(ageField, null)).toBe("");
  });

  it("generates a formatted .xlsx workbook with frozen header, AutoFilter, UTF-8 Vietnamese, text phone column, multi-choice join, and formula protection", async () => {
    const opt5k = createOption("5KM");
    const optStretch = createOption("Giãn cơ");
    const optCoffee = createOption("Cà phê");

    const phoneField = createCustomField("phone", 2, { label: "Số điện thoại" });
    const distanceField: RadioFormField = {
      id: "fld_distance",
      label: "Cự ly",
      type: "radio",
      required: true,
      isSystem: false,
      order: 3,
      options: [opt5k],
    };
    const activitiesField: CheckboxFormField = {
      id: "fld_activities",
      label: "Hoạt động sau chạy",
      type: "checkbox",
      required: false,
      isSystem: false,
      order: 4,
      options: [optStretch, optCoffee],
    };
    const noteField = createCustomField("textarea", 5, { label: "Ghi chú" });

    const buffer = await buildRegistrationsExcelBuffer({
      eventTitle: "WAVE Social Run Đà Nẵng",
      customFields: [phoneField, distanceField, activitiesField, noteField],
      rows: [
        {
          fullName: "Nguyễn Thị Hồng Nhung",
          email: "nhung@wave.run",
          status: "CONFIRMED",
          answers: {
            [phoneField.id]: "0905000123",
            [distanceField.id]: opt5k.id,
            [activitiesField.id]: [optStretch.id, optCoffee.id],
            [noteField.id]: "=cmd|' /C calc'!A0",
          },
          checkedInAt: new Date("2026-12-06T22:25:00.000Z"), // 07/12/2026 05:25 Asia/Ho_Chi_Minh
          createdAt: new Date("2026-12-06T00:30:00.000Z"), // 06/12/2026 07:30 Asia/Ho_Chi_Minh
        },
        {
          fullName: "Trần Minh Tuấn",
          email: "tuan@wave.run",
          status: "CONFIRMED",
          answers: {},
          checkedInAt: null,
          createdAt: new Date("2026-12-06T01:00:00.000Z"), // 06/12/2026 08:00 Asia/Ho_Chi_Minh
        },
      ],
    });

    const parsed = new ExcelJS.Workbook();
    await parsed.xlsx.load(buffer as unknown as Parameters<typeof parsed.xlsx.load>[0]);

    const sheet = parsed.getWorksheet("Danh sách Runner");
    expect(sheet).toBeDefined();
    expect(sheet?.views?.[0]).toMatchObject({ state: "frozen", ySplit: 1 });
    expect(sheet?.autoFilter).toBeDefined();

    // Header row order
    const headerRow = sheet!.getRow(1);
    expect(headerRow.values).toEqual([
      undefined,
      "STT",
      "Họ và tên",
      "Email",
      "Số điện thoại",
      "Cự ly",
      "Hoạt động sau chạy",
      "Ghi chú",
      "Trạng thái",
      "Thời gian đăng ký",
      "Check-in",
      "Thời gian check-in",
    ]);
    expect(headerRow.getCell(1).font?.bold).toBe(true);

    // Data row verification (checked-in runner)
    const dataRow = sheet!.getRow(2);
    expect(dataRow.getCell(1).value).toBe(1);
    expect(dataRow.getCell(2).value).toBe("Nguyễn Thị Hồng Nhung");
    expect(dataRow.getCell(3).value).toBe("nhung@wave.run");
    expect(dataRow.getCell(4).value).toBe("0905000123");
    expect(dataRow.getCell(4).numFmt).toBe("@");
    expect(dataRow.getCell(5).value).toBe("5KM");
    expect(dataRow.getCell(6).value).toBe("Giãn cơ, Cà phê");
    expect(dataRow.getCell(7).value).toBe("'=cmd|' /C calc'!A0");
    expect(dataRow.getCell(8).value).toBe("CONFIRMED");
    expect(dataRow.getCell(9).value).toBe("06/12/2026 07:30");
    expect(dataRow.getCell(10).value).toBe("Đã check-in");
    expect(dataRow.getCell(11).value).toBe("07/12/2026 05:25");

    // Second row (not checked in yet)
    const row3 = sheet!.getRow(3);
    expect(row3.getCell(10).value).toBe("Chưa check-in");
    expect(row3.getCell(11).value).toBe("");
  });

  it("validates check-in toggle payloads and checkIn query filter parameters", () => {
    expect(toggleAdminCheckInSchema.safeParse({ checkedIn: true }).success).toBe(
      true,
    );
    expect(
      toggleAdminCheckInSchema.safeParse({ checkedIn: false }).success,
    ).toBe(true);
    expect(
      toggleAdminCheckInSchema.safeParse({ checkedIn: "yes" }).success,
    ).toBe(false);
    expect(
      toggleAdminCheckInSchema.safeParse({ checkedIn: true, extra: 1 }).success,
    ).toBe(false);

    const params = new URLSearchParams(
      "status=CONFIRMED&checkIn=NOT_CHECKED_IN&sortBy=checkedInAt&sortOrder=desc",
    );
    const parsed = listAdminRegistrationsQuerySchema.parse(
      parseAdminRegistrationsSearchParams(params),
    );
    expect(parsed.checkIn).toBe("NOT_CHECKED_IN");
    expect(parsed.sortBy).toBe("checkedInAt");
  });
});

