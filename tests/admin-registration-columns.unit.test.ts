import { describe, expect, it } from "vitest";
import {
  findDefaultPhoneFieldId,
  getAllColumnKeys,
  getDefaultVisibleColumnKeys,
  isPhoneCustomField,
  isSameColumnSelection,
  sanitizeVisibleColumnKeys,
  toCustomColumnKey,
} from "@/lib/admin-registration-columns";

describe("Admin registration table column visibility helpers", () => {
  const sampleFields = [
    {
      id: "fld_phone",
      type: "phone" as const,
      label: "SĐT của bạn / Your phone number",
    },
    {
      id: "fld_gender",
      type: "radio" as const,
      label: "Bạn là / Your gender",
    },
    {
      id: "fld_job",
      type: "select" as const,
      label: "Công việc hiện tại / Your current job",
    },
  ];

  it("shows only STT, Check-in, Họ và tên, Email, SĐT, Trạng thái, Thời gian đăng ký, Thao tác by default", () => {
    expect(getDefaultVisibleColumnKeys(sampleFields)).toEqual([
      "stt",
      "checkIn",
      "fullName",
      "email",
      "field:fld_phone",
      "status",
      "createdAt",
      "actions",
    ]);
  });

  it("detects Vietnamese SĐT / Số điện thoại / Phone labels even when field type is text", () => {
    expect(
      isPhoneCustomField({
        type: "text",
        label: "SĐT của bạn / Your phone number",
      }),
    ).toBe(true);
    expect(
      isPhoneCustomField({
        type: "text",
        label: "Số điện thoại liên hệ",
      }),
    ).toBe(true);
    expect(
      isPhoneCustomField({
        type: "text",
        label: "Hotel preference",
      }),
    ).toBe(false);
  });

  it("prefers primary runner phone over emergency contact phone", () => {
    const fields = [
      {
        id: "fld_emergency",
        type: "phone" as const,
        label: "SĐT liên hệ khẩn cấp / Emergency contact",
      },
      {
        id: "fld_runner_phone",
        type: "phone" as const,
        label: "SĐT của bạn / Your phone number",
      },
    ];
    expect(findDefaultPhoneFieldId(fields)).toBe("fld_runner_phone");
  });

  it("returns 7 system columns when event has no phone field", () => {
    const nonPhoneFields = [
      { id: "fld_gender", type: "radio" as const, label: "Bạn là" },
    ];
    expect(getDefaultVisibleColumnKeys(nonPhoneFields)).toEqual([
      "stt",
      "checkIn",
      "fullName",
      "email",
      "status",
      "createdAt",
      "actions",
    ]);
  });

  it("sanitizes persisted column keys, removing stale/duplicate IDs and falling back to defaults when empty", () => {
    expect(
      sanitizeVisibleColumnKeys(
        ["stt", "fullName", "field:fld_gender", "field:deleted", "fullName"],
        sampleFields,
      ),
    ).toEqual(["stt", "fullName", "field:fld_gender"]);

    expect(
      sanitizeVisibleColumnKeys(["field:deleted_only"], sampleFields),
    ).toEqual(getDefaultVisibleColumnKeys(sampleFields));

    expect(sanitizeVisibleColumnKeys(null, sampleFields)).toEqual(
      getDefaultVisibleColumnKeys(sampleFields),
    );
  });

  it("computes all column keys and compares selections order-independently", () => {
    expect(getAllColumnKeys(sampleFields)).toEqual([
      "stt",
      "checkIn",
      "fullName",
      "email",
      toCustomColumnKey("fld_phone"),
      toCustomColumnKey("fld_gender"),
      toCustomColumnKey("fld_job"),
      "status",
      "createdAt",
      "actions",
    ]);

    expect(
      isSameColumnSelection(["stt", "email"], ["email", "stt"]),
    ).toBe(true);
    expect(isSameColumnSelection(["stt", "email"], ["stt"])).toBe(false);
  });
});

