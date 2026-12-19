import { describe, expect, it } from "vitest";
import {
  DEFAULT_SANTA_TAG_LABEL,
  detectDefaultCheckInTag,
  doesRegistrationMatchCheckInTag,
  getDefaultCheckInTagLabel,
  isNegativeOptionLabel,
  isPositiveOptionLabel,
  isSameCheckInTagConfig,
  isSantaGiftText,
  resolveCheckInTagConfig,
} from "@/lib/admin-checkin-tag";
import type {
  CheckboxFormField,
  FormField,
  RadioFormField,
  SelectFormField,
} from "@/lib/form-schema";
import {
  listAdminRegistrationsQuerySchema,
  parseAdminRegistrationsSearchParams,
} from "@/lib/validations/registration.schema";

describe("Admin check-in highlight tag (Santa gift exchange) helpers", () => {
  const santaRadioField: RadioFormField = {
    id: "fld_santa_radio",
    label: "Bạn có tham gia trao đổi quà Secret Santa không?",
    type: "radio",
    required: true,
    isSystem: false,
    order: 2,
    options: [
      { id: "opt_yes", label: "Có, mình tham gia!" },
      { id: "opt_no", label: "Không, mình chỉ chạy" },
    ],
  };

  const phoneField: FormField = {
    id: "fld_phone",
    label: "Số điện thoại",
    type: "phone",
    required: true,
    isSystem: false,
    order: 3,
  };

  const channelField: RadioFormField = {
    id: "fld_channel",
    label: "Bạn biết đến WAVE qua kênh nào?",
    type: "radio",
    required: false,
    isSystem: false,
    order: 4,
    options: [
      { id: "opt_ig", label: "Instagram" },
      { id: "opt_fb", label: "Facebook" },
    ],
  };

  it("recognizes Santa and gift exchange phrases while avoiding false positives on Vietnamese 'qua'", () => {
    expect(isSantaGiftText("Bạn có tham gia trao đổi quà santar không?")).toBe(
      true,
    );
    expect(isSantaGiftText("Secret Santa Gift Exchange")).toBe(true);
    expect(isSantaGiftText("Nhận & đổi quà Giáng sinh")).toBe(true);
    expect(isSantaGiftText("Mang quà Noel")).toBe(true);
    expect(isSantaGiftText("Bạn biết đến WAVE qua kênh nào?")).toBe(false);
    expect(isSantaGiftText("Cự ly chạy 5KM")).toBe(false);
  });

  it("distinguishes negative vs positive Vietnamese and English option labels", () => {
    expect(isNegativeOptionLabel("Không tham gia")).toBe(true);
    expect(isNegativeOptionLabel("Không, mình chỉ chạy")).toBe(true);
    expect(isNegativeOptionLabel("No, maybe next time")).toBe(true);
    expect(isPositiveOptionLabel("Không tham gia")).toBe(false);

    expect(isPositiveOptionLabel("Có")).toBe(true);
    expect(isPositiveOptionLabel("Có, mình tham gia!")).toBe(true);
    expect(isPositiveOptionLabel("Tham gia")).toBe(true);
    expect(isPositiveOptionLabel("Yes, I'm in!")).toBe(true);
  });

  it("auto-detects a radio Santa question and selects only the positive option", () => {
    const detected = detectDefaultCheckInTag([
      phoneField,
      channelField,
      santaRadioField,
    ]);

    expect(detected).toEqual({
      fieldId: "fld_santa_radio",
      optionIds: ["opt_yes"],
      label: DEFAULT_SANTA_TAG_LABEL,
      isAutoDetected: true,
    });
  });

  it("auto-detects multi-tier Santa options when one option is clearly negative", () => {
    const tierField: SelectFormField = {
      id: "fld_santa_tier",
      label: "Mức quà trao đổi Santa bạn chọn",
      type: "select",
      required: true,
      isSystem: false,
      order: 2,
      options: [
        { id: "opt_100k", label: "Quà dưới 100K" },
        { id: "opt_200k", label: "Quà 100K - 200K" },
        { id: "opt_none", label: "Không tham gia" },
      ],
    };

    expect(detectDefaultCheckInTag([tierField])).toEqual({
      fieldId: "fld_santa_tier",
      optionIds: ["opt_100k", "opt_200k"],
      label: DEFAULT_SANTA_TAG_LABEL,
      isAutoDetected: true,
    });
  });

  it("auto-detects a Santa option nested inside a multi-activity checkbox question", () => {
    const activityCheckbox: CheckboxFormField = {
      id: "fld_activities",
      label: "Hoạt động bạn muốn tham gia sau buổi chạy",
      type: "checkbox",
      required: false,
      isSystem: false,
      order: 2,
      options: [
        { id: "opt_coffee", label: "Uống cà phê giao lưu" },
        { id: "opt_santa", label: "Trao đổi quà Secret Santa" },
        { id: "opt_photo", label: "Chụp ảnh nhóm" },
      ],
    };

    expect(detectDefaultCheckInTag([channelField, activityCheckbox])).toEqual({
      fieldId: "fld_activities",
      optionIds: ["opt_santa"],
      label: DEFAULT_SANTA_TAG_LABEL,
      isAutoDetected: true,
    });
  });

  it("returns null when no Santa or gift exchange field exists", () => {
    expect(detectDefaultCheckInTag([phoneField, channelField])).toBeNull();
  });

  it("matches runner answers accurately for radio/select and checkbox fields", () => {
    const radioConfig = { fieldId: "fld_santa_radio", optionIds: ["opt_yes"] };
    expect(
      doesRegistrationMatchCheckInTag(
        { fld_santa_radio: "opt_yes" },
        santaRadioField,
        radioConfig,
      ),
    ).toBe(true);
    expect(
      doesRegistrationMatchCheckInTag(
        { fld_santa_radio: "opt_no" },
        santaRadioField,
        radioConfig,
      ),
    ).toBe(false);
    expect(
      doesRegistrationMatchCheckInTag({}, santaRadioField, radioConfig),
    ).toBe(false);

    const checkboxField: CheckboxFormField = {
      id: "fld_activities",
      label: "Hoạt động",
      type: "checkbox",
      required: false,
      isSystem: false,
      order: 2,
      options: [
        { id: "opt_coffee", label: "Cà phê" },
        { id: "opt_santa", label: "Quà Santa" },
      ],
    };
    const checkboxConfig = {
      fieldId: "fld_activities",
      optionIds: ["opt_santa"],
    };
    expect(
      doesRegistrationMatchCheckInTag(
        { fld_activities: ["opt_coffee", "opt_santa"] },
        checkboxField,
        checkboxConfig,
      ),
    ).toBe(true);
    expect(
      doesRegistrationMatchCheckInTag(
        { fld_activities: ["opt_coffee"] },
        checkboxField,
        checkboxConfig,
      ),
    ).toBe(false);
  });

  it("resolves persisted preferences safely and falls back when stale IDs are present", () => {
    const fields: FormField[] = [santaRadioField, channelField];

    // Explicit disable overrides auto-detection
    expect(resolveCheckInTagConfig({ mode: "disabled" }, fields)).toBeNull();

    // Valid custom selection
    expect(
      resolveCheckInTagConfig(
        {
          mode: "custom",
          fieldId: "fld_channel",
          optionIds: ["opt_ig", "opt_deleted"],
          label: "Từ Instagram",
        },
        fields,
      ),
    ).toEqual({
      fieldId: "fld_channel",
      optionIds: ["opt_ig"],
      label: "Từ Instagram",
      isAutoDetected: false,
    });

    // Deleted field or all-deleted options fall back to auto-detection
    expect(
      resolveCheckInTagConfig(
        {
          mode: "custom",
          fieldId: "fld_deleted",
          optionIds: ["opt_x"],
          label: "Cũ",
        },
        fields,
      ),
    ).toEqual(detectDefaultCheckInTag(fields));

    expect(
      resolveCheckInTagConfig(
        {
          mode: "custom",
          fieldId: "fld_channel",
          optionIds: ["opt_deleted"],
          label: "Cũ",
        },
        fields,
      ),
    ).toEqual(detectDefaultCheckInTag(fields));
  });

  it("computes sensible default labels and compares tag configs accurately", () => {
    expect(getDefaultCheckInTagLabel(santaRadioField, ["opt_yes"])).toBe(
      DEFAULT_SANTA_TAG_LABEL,
    );
    expect(getDefaultCheckInTagLabel(channelField, ["opt_ig"])).toBe(
      "Instagram",
    );

    expect(
      isSameCheckInTagConfig(
        {
          fieldId: "fld_1",
          optionIds: ["a", "b"],
          label: "Quà Santa",
          isAutoDetected: true,
        },
        {
          fieldId: "fld_1",
          optionIds: ["b", "a"],
          label: "Quà Santa",
          isAutoDetected: false,
        },
      ),
    ).toBe(true);
  });

  it("parses single and repeated answer[fieldId] query params cleanly", () => {
    const singleParams = new URLSearchParams("answer[fld_santa]=opt_yes");
    const parsedSingle = listAdminRegistrationsQuerySchema.parse(
      parseAdminRegistrationsSearchParams(singleParams),
    );
    expect(parsedSingle.answerFilters).toEqual({ fld_santa: "opt_yes" });

    const multiParams = new URLSearchParams(
      "answer[fld_santa]=opt_100k&answer[fld_santa]=opt_200k&answer[fld_santa]=opt_100k",
    );
    const parsedMulti = listAdminRegistrationsQuerySchema.parse(
      parseAdminRegistrationsSearchParams(multiParams),
    );
    expect(parsedMulti.answerFilters).toEqual({
      fld_santa: ["opt_100k", "opt_200k"],
    });
  });
});

