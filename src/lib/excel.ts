import ExcelJS from "exceljs";
import type { RegistrationStatus } from "@prisma/client";
import { formatVietnamDateTime, formatVietnamIsoDate } from "@/lib/date";
import { isChoiceFormField, type FormField } from "@/lib/form-schema";

const FORMULA_INJECTION_REGEX = /^[=+\-@\t\r]/;
const LEADING_SPACE_FORMULA_REGEX = /^\s+[=+\-@]/;

/**
 * Neutralizes spreadsheet formula injection (CSV/Excel DDE & formula execution)
 * by prefixing a single quote `'` whenever a cell value starts with `=`, `+`,
 * `-`, `@`, `\t`, `\r` (or leading whitespace followed by a formula trigger).
 */
export function sanitizeSpreadsheetCell(value: string): string {
  if (!value) return "";
  if (
    FORMULA_INJECTION_REGEX.test(value) ||
    LEADING_SPACE_FORMULA_REGEX.test(value)
  ) {
    return `'${value}`;
  }
  return value;
}

/**
 * Resolves a stored JSONB dynamic answer for a given FormField into a
 * human-readable UTF-8 string (shared by Admin Runner Table, Detail View, and Excel Export).
 */
export function formatDynamicAnswerDisplay(
  field: FormField,
  rawValue: unknown,
): string {
  if (rawValue === null || rawValue === undefined) {
    return "";
  }

  if (isChoiceFormField(field)) {
    const optionMap = new Map(
      field.options.map((option) => [option.id, option.label]),
    );

    if (field.type === "checkbox") {
      if (!Array.isArray(rawValue)) return "";
      return rawValue
        .filter((item): item is string => typeof item === "string" && item.length > 0)
        .map((optionId) => optionMap.get(optionId) ?? optionId)
        .join(", ");
    }

    if (typeof rawValue === "string") {
      return optionMap.get(rawValue) ?? rawValue;
    }

    return "";
  }

  if (field.type === "number") {
    if (typeof rawValue === "number" && Number.isFinite(rawValue)) {
      return String(rawValue);
    }
    if (typeof rawValue === "string") {
      return rawValue.trim();
    }
    return "";
  }

  if (typeof rawValue === "string") {
    return rawValue;
  }

  if (typeof rawValue === "number" || typeof rawValue === "boolean") {
    return String(rawValue);
  }

  return "";
}

/**
 * Builds the standardized export filename:
 * `WAVE_[event-slug]_[YYYY-MM-DD].xlsx` (date in Asia/Ho_Chi_Minh).
 */
export function buildRegistrationsExportFilename(
  eventSlug: string,
  now: Date = new Date(),
): string {
  const safeSlug =
    eventSlug
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, "-")
      .replace(/^-+|-+$/g, "") || "event";
  const datePart = formatVietnamIsoDate(now);
  return `WAVE_${safeSlug}_${datePart}.xlsx`;
}

export interface ExcelRegistrationRow {
  fullName: string;
  email: string;
  status: RegistrationStatus;
  answers: Record<string, unknown>;
  checkedInAt?: Date | string | null;
  createdAt: Date | string;
}

export interface BuildRegistrationsExcelInput {
  eventTitle: string;
  customFields: FormField[];
  rows: ExcelRegistrationRow[];
}

function estimateColumnWidth(header: string, values: string[]): number {
  let maxLen = header.length + 4; // room for AutoFilter dropdown icon
  for (const val of values) {
    const longestLine = val
      .split(/\r?\n/)
      .reduce((acc, line) => Math.max(acc, line.length), 0);
    if (longestLine > maxLen) {
      maxLen = longestLine;
    }
  }
  return Math.min(48, Math.max(12, maxLen + 3));
}

/**
 * Generates an in-memory `.xlsx` Buffer using ExcelJS with:
 * - Styled frozen header row + AutoFilter
 * - Auto-fitted column widths + Vietnamese UTF-8 support
 * - Phone columns forced to Text (`@`) so leading zeros are never stripped
 * - Multiple-choice answers resolved to labels joined by `, `
 * - Formula injection protection on every text cell
 */
export async function buildRegistrationsExcelBuffer(
  input: BuildRegistrationsExcelInput,
): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "WAVE Hub";
  workbook.created = new Date();
  workbook.title = input.eventTitle;

  const worksheet = workbook.addWorksheet("Danh sách Runner", {
    views: [{ state: "frozen", ySplit: 1 }],
  });

  const nonSystemFields = input.customFields.filter((field) => !field.isSystem);

  const headers: string[] = [
    "STT",
    "Họ và tên",
    "Email",
    ...nonSystemFields.map((field) =>
      sanitizeSpreadsheetCell(field.label.trim() || field.id),
    ),
    "Trạng thái",
    "Thời gian đăng ký",
    "Check-in",
    "Thời gian check-in",
  ];

  const columnValues: string[][] = headers.map(() => []);

  // Configure columns
  worksheet.columns = headers.map((header, idx) => ({
    header,
    key: `col_${idx}`,
    width: idx === 0 ? 8 : 18,
  }));

  // Style header row
  const headerRow = worksheet.getRow(1);
  headerRow.height = 28;
  headerRow.eachCell((cell) => {
    cell.font = {
      name: "Calibri",
      size: 11,
      bold: true,
      color: { argb: "FFFFFFFF" },
    };
    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF0036FF" },
    };
    cell.alignment = {
      vertical: "middle",
      horizontal: "left",
      wrapText: false,
    };
    cell.border = {
      top: { style: "thin", color: { argb: "FF002AD1" } },
      bottom: { style: "medium", color: { argb: "FF002AD1" } },
      left: { style: "thin", color: { argb: "FF3B5BFF" } },
      right: { style: "thin", color: { argb: "FF3B5BFF" } },
    };
  });
  headerRow.getCell(1).alignment = { vertical: "middle", horizontal: "center" };

  // Mark phone columns as Text (`@`) upfront
  const phoneColumnIndexes = new Set<number>();
  nonSystemFields.forEach((field, fieldIdx) => {
    if (field.type === "phone") {
      const colNumber = 4 + fieldIdx; // 1-based: STT(1), Name(2), Email(3), dynamic(4..)
      phoneColumnIndexes.add(colNumber);
      worksheet.getColumn(colNumber).numFmt = "@";
    }
  });

  // Populate runner rows
  input.rows.forEach((row, rowIndex) => {
    const stt = rowIndex + 1;
    const safeName = sanitizeSpreadsheetCell(row.fullName);
    const safeEmail = sanitizeSpreadsheetCell(row.email);
    const registeredAt = formatVietnamDateTime(row.createdAt);
    const isCheckedIn = Boolean(row.checkedInAt);
    const checkInLabel = isCheckedIn ? "Đã check-in" : "Chưa check-in";
    const checkedInAtDisplay = row.checkedInAt
      ? formatVietnamDateTime(row.checkedInAt)
      : "";

    const dynamicCells: (string | number)[] = nonSystemFields.map((field) => {
      const rawValue = row.answers[field.id];
      if (
        field.type === "number" &&
        typeof rawValue === "number" &&
        Number.isFinite(rawValue)
      ) {
        return rawValue;
      }

      const display = formatDynamicAnswerDisplay(field, rawValue);
      return sanitizeSpreadsheetCell(display);
    });

    const rowValues: (string | number)[] = [
      stt,
      safeName,
      safeEmail,
      ...dynamicCells,
      row.status,
      registeredAt,
      checkInLabel,
      checkedInAtDisplay,
    ];

    const addedRow = worksheet.addRow(rowValues);
    addedRow.height = 22;

    rowValues.forEach((val, colIdx) => {
      const strVal = String(val ?? "");
      columnValues[colIdx]?.push(strVal);

      const cell = addedRow.getCell(colIdx + 1);
      cell.font = {
        name: "Calibri",
        size: 11,
        color: { argb: "FF0A0D14" },
      };
      cell.alignment = {
        vertical: "middle",
        horizontal: colIdx === 0 ? "center" : "left",
        wrapText: false,
      };
      cell.border = {
        bottom: { style: "thin", color: { argb: "FFE2E7F0" } },
      };

      if (phoneColumnIndexes.has(colIdx + 1)) {
        cell.numFmt = "@";
      }

      // Subtle zebra striping for readability
      if (rowIndex % 2 === 1) {
        cell.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: "FFF8FAFC" },
        };
      }
    });

    // Subtle status badge text tint on status & check-in columns
    const statusColNumber = 4 + nonSystemFields.length;
    const statusCell = addedRow.getCell(statusColNumber);
    statusCell.font = {
      name: "Calibri",
      size: 11,
      bold: true,
      color: { argb: row.status === "CONFIRMED" ? "FF065F46" : "FF991B1B" },
    };

    const checkInColNumber = statusColNumber + 2;
    const checkInCell = addedRow.getCell(checkInColNumber);
    checkInCell.font = {
      name: "Calibri",
      size: 11,
      bold: isCheckedIn,
      color: { argb: isCheckedIn ? "FF065F46" : "FF64748B" },
    };
  });

  // Auto-fit column widths
  headers.forEach((header, idx) => {
    const col = worksheet.getColumn(idx + 1);
    col.width = idx === 0 ? 8 : estimateColumnWidth(header, columnValues[idx] ?? []);
  });

  // Enable AutoFilter on full data range
  worksheet.autoFilter = {
    from: { row: 1, column: 1 },
    to: {
      row: Math.max(1, input.rows.length + 1),
      column: headers.length,
    },
  };

  const arrayBuffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(arrayBuffer);
}

