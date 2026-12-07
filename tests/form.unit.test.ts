import { describe, expect, it } from "vitest";
import { validateFormSchemaIntegrity } from "@/lib/form-integrity";
import {
  FORM_FIELD_TYPES,
  FORM_SCHEMA_VERSION,
  MAX_CUSTOM_FIELDS,
  SYSTEM_FIELD_IDS,
  createCustomField,
  createDefaultFormSchema,
  createOption,
  duplicateCustomField,
  normalizeStoredFormSchema,
  reindexFields,
  reorderFields,
  sortAndReindexFields,
  type CheckboxFormField,
  type FormField,
  type FormSchema,
  type RadioFormField,
} from "@/lib/form-schema";
import {
  formSchemaValidator,
  isValidPublishableFormSchema,
  validateFormAnswers,
} from "@/lib/validations/form.schema";

describe("Phase 5 Dynamic Form Schema & Validation Unit Tests", () => {
  it("creates a valid default form schema with mandatory full_name and email system fields", () => {
    const schema = createDefaultFormSchema();
    expect(schema.version).toBe(FORM_SCHEMA_VERSION);
    expect(schema.fields).toHaveLength(2);
    expect(schema.fields[0]).toMatchObject({
      id: SYSTEM_FIELD_IDS.FULL_NAME,
      type: "text",
      required: true,
      isSystem: true,
      order: 0,
    });
    expect(schema.fields[1]).toMatchObject({
      id: SYSTEM_FIELD_IDS.EMAIL,
      type: "email",
      required: true,
      isSystem: true,
      order: 1,
    });

    const parsed = formSchemaValidator.safeParse(schema);
    expect(parsed.success).toBe(true);
  });

  it("supports all 9 field types and reindexes order cleanly", () => {
    const base = createDefaultFormSchema();
    const allNine = FORM_FIELD_TYPES.map((type, idx) =>
      createCustomField(type, idx + 10, { label: `Question ${type}` }),
    );
    const schema: FormSchema = {
      version: FORM_SCHEMA_VERSION,
      fields: [...base.fields, ...allNine],
    };

    const parsed = formSchemaValidator.safeParse(schema);
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.fields).toHaveLength(11);
      expect(parsed.data.fields.map((f) => f.order)).toEqual([
        0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10,
      ]);
    }
  });

  it("duplicates a custom field with fresh stable field ID and option IDs while blocking system field duplication", () => {
    const base = createDefaultFormSchema();
    expect(() => duplicateCustomField(base.fields[0]!, 2)).toThrow(
      /System fields cannot be duplicated/,
    );

    const radio = createCustomField("radio", 2, {
      label: "Distance",
      options: ["5KM", "10KM"],
      required: true,
    }) as RadioFormField;

    const copy = duplicateCustomField(radio, 3) as RadioFormField;
    expect(copy.id).not.toBe(radio.id);
    expect(copy.label).toContain("(Copy)");
    expect(copy.options).toHaveLength(2);
    expect(copy.options[0]!.id).not.toBe(radio.options[0]!.id);
    expect(copy.options[1]!.id).not.toBe(radio.options[1]!.id);
    expect(copy.options.map((o) => o.label)).toEqual(["5KM", "10KM"]);
  });

  it("rejects deleting system fields, altering system field types, or making system fields optional", () => {
    const base = createDefaultFormSchema();

    // Missing email system field
    expect(
      formSchemaValidator.safeParse({
        version: 1,
        fields: [base.fields[0]!],
      }).success,
    ).toBe(false);

    // Changing system field type
    expect(
      formSchemaValidator.safeParse({
        version: 1,
        fields: [
          { ...base.fields[0]!, type: "number" },
          base.fields[1]!,
        ],
      }).success,
    ).toBe(false);

    // Making system field optional
    expect(
      formSchemaValidator.safeParse({
        version: 1,
        fields: [
          { ...base.fields[0]!, required: false },
          base.fields[1]!,
        ],
      }).success,
    ).toBe(false);

    // Forging isSystem on a custom field
    const forgedCustom = {
      ...createCustomField("text", 2, { label: "Fake system" }),
      isSystem: true,
    };
    expect(
      formSchemaValidator.safeParse({
        version: 1,
        fields: [...base.fields, forgedCustom],
      }).success,
    ).toBe(false);
  });

  it("rejects duplicate field IDs, duplicate option IDs, empty options, bad validation ranges, and >30 custom fields", () => {
    const base = createDefaultFormSchema();
    const f1 = createCustomField("text", 2, { label: "First" });
    const f2 = { ...createCustomField("text", 3, { label: "Dup" }), id: f1.id };

    expect(
      formSchemaValidator.safeParse({
        version: 1,
        fields: [...base.fields, f1, f2],
      }).success,
    ).toBe(false);

    // Duplicate option ID
    const sharedOpt = createOption("5KM");
    const badRadio: RadioFormField = {
      id: "fld_dup_opt",
      label: "Distance",
      type: "radio",
      required: true,
      isSystem: false,
      order: 2,
      options: [sharedOpt, { id: sharedOpt.id, label: "10KM" }],
    };
    expect(
      formSchemaValidator.safeParse({
        version: 1,
        fields: [...base.fields, badRadio],
      }).success,
    ).toBe(false);

    // Empty options
    expect(
      formSchemaValidator.safeParse({
        version: 1,
        fields: [...base.fields, { ...badRadio, options: [] }],
      }).success,
    ).toBe(false);

    // Invalid number min > max
    expect(
      formSchemaValidator.safeParse({
        version: 1,
        fields: [
          ...base.fields,
          {
            id: "fld_age",
            label: "Tuổi",
            type: "number",
            required: false,
            isSystem: false,
            order: 2,
            validation: { min: 50, max: 20 },
          },
        ],
      }).success,
    ).toBe(false);

    // Exceeding MAX_CUSTOM_FIELDS
    const tooMany = Array.from({ length: MAX_CUSTOM_FIELDS + 1 }, (_, i) =>
      createCustomField("text", i + 2, { label: `Q ${i}` }),
    );
    expect(
      formSchemaValidator.safeParse({
        version: 1,
        fields: [...base.fields, ...tooMany],
      }).success,
    ).toBe(false);
  });

  it("validates runner answers across all 9 types, preserves phone leading zero, separates system fields, and rejects unknown keys", () => {
    const base = createDefaultFormSchema();
    const phone = createCustomField("phone", 2, {
      label: "SĐT",
      required: true,
    });
    const note = createCustomField("textarea", 3, {
      label: "Ghi chú",
      required: false,
    });
    const age: FormField = {
      id: "fld_age",
      label: "Tuổi",
      type: "number",
      required: true,
      isSystem: false,
      order: 4,
      validation: { min: 16, max: 80 },
    };
    const distance = createCustomField("radio", 5, {
      label: "Cự ly",
      required: true,
      options: ["5KM"],
    }) as RadioFormField;
    const pace = createCustomField("select", 6, {
      label: "Pace",
      required: true,
      options: ["Pace 6:00", "Pace 7:00"],
    }) as RadioFormField;
    const interests: CheckboxFormField = {
      id: "fld_interests",
      label: "Hoạt động",
      type: "checkbox",
      required: true,
      isSystem: false,
      order: 7,
      options: [createOption("Coffee"), createOption("Stretch")],
      validation: { minSelected: 1, maxSelected: 2 },
    };
    const dob: FormField = {
      id: "fld_dob",
      label: "Ngày sinh",
      type: "date",
      required: true,
      isSystem: false,
      order: 8,
      validation: { minDate: "1950-01-01", maxDate: "2012-12-31" },
    };

    const schema: FormSchema = {
      version: 1,
      fields: sortAndReindexFields([
        ...base.fields,
        phone,
        note,
        age,
        distance,
        pace,
        interests,
        dob,
      ]),
    };

    const ok = validateFormAnswers(schema, {
      full_name: "  Nguyen Van Wave  ",
      email: "  Runner.Test@Example.COM ",
      [phone.id]: "0901234567",
      [note.id]: "Lần đầu tham gia",
      [age.id]: "26",
      [distance.id]: distance.options[0]!.id,
      [pace.id]: pace.options[1]!.id,
      [interests.id]: [interests.options[0]!.id],
      [dob.id]: "1998-05-12",
    });

    expect(ok.success).toBe(true);
    if (ok.success) {
      expect(ok.data.fullName).toBe("Nguyen Van Wave");
      expect(ok.data.email).toBe("Runner.Test@Example.COM");
      expect(ok.data.normalizedEmail).toBe("runner.test@example.com");
      expect(ok.data.answers[phone.id]).toBe("0901234567");
      expect(typeof ok.data.answers[phone.id]).toBe("string");
      expect(ok.data.answers[age.id]).toBe(26);
      expect(ok.data.answers[SYSTEM_FIELD_IDS.FULL_NAME]).toBeUndefined();
      expect(ok.data.answers[SYSTEM_FIELD_IDS.EMAIL]).toBeUndefined();
    }

    // Reject unknown key + out-of-range number + numeric phone
    const bad = validateFormAnswers(schema, {
      full_name: "Nguyen",
      email: "ok@example.com",
      [phone.id]: 901234567,
      [age.id]: 12,
      [distance.id]: "invalid_option_id",
      [pace.id]: pace.options[0]!.id,
      [interests.id]: [],
      [dob.id]: "2020-01-01",
      injected_unknown_key: "hack",
    });

    expect(bad.success).toBe(false);
    if (!bad.success) {
      expect(bad.fieldErrors.injected_unknown_key).toBeDefined();
      expect(bad.fieldErrors[phone.id]).toBeDefined();
      expect(bad.fieldErrors[age.id]).toBeDefined();
      expect(bad.fieldErrors[distance.id]).toBeDefined();
      expect(bad.fieldErrors[interests.id]).toBeDefined();
      expect(bad.fieldErrors[dob.id]).toBeDefined();
    }
  });

  it("enforces data integrity rules when an event already has registrations", () => {
    const base = createDefaultFormSchema();
    const opt5k = createOption("5KM");
    const opt10k = createOption("10KM");
    const distance: RadioFormField = {
      id: "fld_distance",
      label: "Cự ly",
      type: "radio",
      required: false,
      isSystem: false,
      order: 2,
      options: [opt5k, opt10k],
    };
    const unusedField = createCustomField("text", 3, {
      label: "Instagram",
      required: false,
    });

    const previousSchema: FormSchema = {
      version: 1,
      fields: [...base.fields, distance, unusedField],
    };

    const usage = {
      totalRegistrations: 3,
      confirmedRegistrations: 2,
      answeredCountsByField: { [distance.id]: 2 },
      usedOptionIdsByField: { [distance.id]: [opt5k.id] },
    };

    // 1. Blocking delete of answered field
    expect(
      validateFormSchemaIntegrity({
        previousSchema,
        nextSchema: { version: 1, fields: [...base.fields, unusedField] },
        usage,
      }).ok,
    ).toBe(false);

    // 2. Blocking field type change
    expect(
      validateFormSchemaIntegrity({
        previousSchema,
        nextSchema: {
          version: 1,
          fields: [
            ...base.fields,
            { ...distance, type: "select" },
            unusedField,
          ],
        },
        usage,
      }).ok,
    ).toBe(false);

    // 3. Blocking deleting or renaming a used option
    expect(
      validateFormSchemaIntegrity({
        previousSchema,
        nextSchema: {
          version: 1,
          fields: [
            ...base.fields,
            { ...distance, options: [opt10k] },
            unusedField,
          ],
        },
        usage,
      }).ok,
    ).toBe(false);

    expect(
      validateFormSchemaIntegrity({
        previousSchema,
        nextSchema: {
          version: 1,
          fields: [
            ...base.fields,
            {
              ...distance,
              options: [{ id: opt5k.id, label: "21KM" }, opt10k],
            },
            unusedField,
          ],
        },
        usage,
      }).ok,
    ).toBe(false);

    // 4. Blocking optional -> required when existing registrations missed answers
    expect(
      validateFormSchemaIntegrity({
        previousSchema,
        nextSchema: {
          version: 1,
          fields: [
            ...base.fields,
            { ...distance, required: true },
            unusedField,
          ],
        },
        usage,
      }).ok,
    ).toBe(false);

    // 5. Blocking adding a new required field
    const newRequired = createCustomField("phone", 4, {
      label: "Phone",
      required: true,
    });
    expect(
      validateFormSchemaIntegrity({
        previousSchema,
        nextSchema: {
          version: 1,
          fields: [...base.fields, distance, unusedField, newRequired],
        },
        usage,
      }).ok,
    ).toBe(false);

    // 6. ALLOWING safe edits: reorder, description, add new option, delete unused option, delete unused field, add new optional field
    const newOptional = createCustomField("phone", 4, {
      label: "Phone",
      required: false,
    });
    const newOpt = createOption("3KM Fun Run");
    const safeNext: FormSchema = {
      version: 1,
      fields: sortAndReindexFields([
        { ...distance, description: "Updated helper", options: [opt5k, newOpt], order: 0 },
        { ...base.fields[0]!, order: 1 },
        { ...base.fields[1]!, order: 2 },
        { ...newOptional, order: 3 },
      ]),
    };
    expect(
      validateFormSchemaIntegrity({
        previousSchema,
        nextSchema: safeNext,
        usage,
      }).ok,
    ).toBe(true);
  });

  it("reorders fields cleanly via reorderFields and reindexFields (including moving system fields)", () => {
    const base = createDefaultFormSchema();
    const pace = createCustomField("select", 2, {
      label: "Pace trung bình",
      options: ["5:00", "6:00"],
    });
    const phone = createCustomField("phone", 3, {
      label: "Số điện thoại",
    });

    const initial = [...base.fields, pace, phone];

    // Move pace (index 2) up to index 1
    const movedUp = reorderFields(initial, 2, 1);
    expect(movedUp.map((f) => f.id)).toEqual([
      SYSTEM_FIELD_IDS.FULL_NAME,
      pace.id,
      SYSTEM_FIELD_IDS.EMAIL,
      phone.id,
    ]);
    expect(movedUp.map((f) => f.order)).toEqual([0, 1, 2, 3]);

    // Drag last item (phone, index 3) to top (index 0)
    const movedToTop = reorderFields(movedUp, 3, 0);
    expect(movedToTop.map((f) => f.id)).toEqual([
      phone.id,
      SYSTEM_FIELD_IDS.FULL_NAME,
      pace.id,
      SYSTEM_FIELD_IDS.EMAIL,
    ]);
    expect(movedToTop.map((f) => f.order)).toEqual([0, 1, 2, 3]);

    // Persisting and re-sorting preserves the new order
    const resorted = sortAndReindexFields(movedToTop);
    expect(resorted.map((f) => f.id)).toEqual(movedToTop.map((f) => f.id));

    // reindexFields respects array order rather than stale .order values
    const manualSwap = [initial[3]!, initial[0]!, initial[1]!, initial[2]!];
    const reindexed = reindexFields(manualSwap);
    expect(reindexed.map((f) => f.id)).toEqual([
      phone.id,
      SYSTEM_FIELD_IDS.FULL_NAME,
      SYSTEM_FIELD_IDS.EMAIL,
      pace.id,
    ]);
    expect(reindexed.map((f) => f.order)).toEqual([0, 1, 2, 3]);
  });

  it("safely normalizes legacy Phase 4 array schemas and rejects corrupted schemas for publish", () => {
    const legacy = normalizeStoredFormSchema([
      {
        id: "fld_phone",
        label: "Phone",
        type: "phone",
        required: true,
        order: 0,
      },
    ]);
    expect(legacy).not.toBeNull();
    expect(legacy?.fields).toHaveLength(3);
    expect(isValidPublishableFormSchema([])).toBe(true);
    expect(isValidPublishableFormSchema({ broken: true })).toBe(false);
    expect(
      isValidPublishableFormSchema({
        version: 1,
        fields: [{ id: "only_one", label: "Bad", type: "text", required: true, isSystem: false, order: 0 }],
      }),
    ).toBe(false);
  });
});

