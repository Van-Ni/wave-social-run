import {
  isChoiceFormField,
  type FormField,
  type FormSchema,
} from "@/lib/form-schema";

export interface FormUsageSnapshot {
  totalRegistrations: number;
  confirmedRegistrations: number;
  answeredCountsByField: Record<string, number>;
  usedOptionIdsByField: Record<string, string[]>;
}

export type FormIntegrityCheckResult =
  | { ok: true }
  | {
      ok: false;
      message: string;
      details: Record<string, string[]>;
    };

function pushDetail(
  details: Record<string, string[]>,
  key: string,
  message: string,
): void {
  if (!details[key]) {
    details[key] = [];
  }
  details[key].push(message);
}

/**
 * Pure data-integrity validator executed inside the locked PostgreSQL transaction
 * before persisting any `events.form_schema` update.
 *
 * When `totalRegistrations === 0`, all custom-field structural edits are allowed.
 * When `totalRegistrations > 0`, destructive or meaning-altering changes to
 * existing fields/options are strictly blocked to preserve historical answers.
 */
export function validateFormSchemaIntegrity(params: {
  previousSchema: FormSchema;
  nextSchema: FormSchema;
  usage: FormUsageSnapshot;
}): FormIntegrityCheckResult {
  const { previousSchema, nextSchema, usage } = params;

  if (usage.totalRegistrations <= 0) {
    return { ok: true };
  }

  const previousMap = new Map<string, FormField>();
  for (const field of previousSchema.fields) {
    previousMap.set(field.id, field);
  }

  const nextMap = new Map<string, FormField>();
  for (const field of nextSchema.fields) {
    nextMap.set(field.id, field);
  }

  const details: Record<string, string[]> = {};
  const messages: string[] = [];

  for (const prevField of previousSchema.fields) {
    if (prevField.isSystem) {
      continue;
    }

    const answeredCount = usage.answeredCountsByField[prevField.id] ?? 0;
    const hasAnswers = answeredCount > 0;
    const nextField = nextMap.get(prevField.id);

    // 1. Cannot delete a field that already has runner answers
    if (!nextField) {
      if (hasAnswers) {
        const msg = `Không thể xóa câu hỏi "${prevField.label}" vì đã có ${answeredCount} runner trả lời.`;
        pushDetail(details, prevField.id, msg);
        messages.push(msg);
      }
      continue;
    }

    // 2. Cannot change field type once event already has registrations
    if (prevField.type !== nextField.type) {
      const msg = `Không thể đổi loại câu hỏi "${prevField.label}" khi sự kiện đã có người đăng ký.`;
      pushDetail(details, prevField.id, msg);
      messages.push(msg);
      continue;
    }

    // 3. Cannot change question meaning (label) once runners have answered it
    if (hasAnswers && prevField.label.trim() !== nextField.label.trim()) {
      const msg = `Không thể đổi nội dung câu hỏi "${prevField.label}" vì đã có người đăng ký trả lời (chỉ có thể chỉnh mô tả, placeholder hoặc thứ tự).`;
      pushDetail(details, prevField.id, msg);
      messages.push(msg);
    }

    // 4. Cannot switch optional -> required if existing registrations lack answers
    if (
      !prevField.required &&
      nextField.required &&
      answeredCount < usage.totalRegistrations
    ) {
      const msg = `Không thể chuyển câu hỏi "${prevField.label}" thành bắt buộc vì dữ liệu đăng ký trước đó chưa có đầy đủ câu trả lời.`;
      pushDetail(details, prevField.id, msg);
      messages.push(msg);
    }

    // 5. Choice options: cannot delete or rename options already chosen by runners
    if (isChoiceFormField(prevField) && isChoiceFormField(nextField)) {
      const usedOptionIds = new Set(
        usage.usedOptionIdsByField[prevField.id] ?? [],
      );
      if (usedOptionIds.size > 0) {
        const nextOptionMap = new Map(
          nextField.options.map((option) => [option.id, option]),
        );

        for (const prevOption of prevField.options) {
          if (!usedOptionIds.has(prevOption.id)) {
            continue;
          }

          const nextOption = nextOptionMap.get(prevOption.id);
          if (!nextOption) {
            const msg = `Không thể xóa lựa chọn "${prevOption.label}" của câu hỏi "${prevField.label}" vì đã có runner chọn.`;
            pushDetail(details, prevField.id, msg);
            messages.push(msg);
          } else if (nextOption.label.trim() !== prevOption.label.trim()) {
            const msg = `Không thể đổi nội dung lựa chọn "${prevOption.label}" của câu hỏi "${prevField.label}" vì đã có runner chọn.`;
            pushDetail(details, prevField.id, msg);
            messages.push(msg);
          }
        }
      }
    }
  }

  // 6. Newly added fields when event already has registrations must be optional
  for (const nextField of nextSchema.fields) {
    if (nextField.isSystem) {
      continue;
    }
    if (!previousMap.has(nextField.id) && nextField.required) {
      const msg = `Sự kiện đã có người đăng ký: câu hỏi mới "${nextField.label}" chỉ có thể thêm ở chế độ không bắt buộc (optional) để bảo toàn dữ liệu cũ.`;
      pushDetail(details, nextField.id, msg);
      messages.push(msg);
    }
  }

  if (messages.length > 0) {
    return {
      ok: false,
      message: messages[0]!,
      details,
    };
  }

  return { ok: true };
}

