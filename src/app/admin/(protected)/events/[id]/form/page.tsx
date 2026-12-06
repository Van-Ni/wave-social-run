import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FileSliders } from "lucide-react";
import { AdminEventTabs } from "@/components/admin/admin-event-tabs";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { EmptyState } from "@/components/shared/status-states";
import { Badge } from "@/components/ui/badge";
import { requireAdminPage } from "@/lib/auth";
import { AppError } from "@/lib/errors";
import { getAdminEventById } from "@/services/event.service";

export const metadata: Metadata = {
  title: "Registration Form",
};

interface AdminEventFormPageProps {
  params: Promise<{ id: string }>;
}

export default async function AdminEventFormBuilderPage({
  params,
}: AdminEventFormPageProps) {
  await requireAdminPage();
  const { id } = await params;

  let event;
  try {
    event = await getAdminEventById(id);
  } catch (error) {
    if (error instanceof AppError && error.status === 404) {
      notFound();
    }
    throw error;
  }

  const fieldCount = Array.isArray(event.formSchema)
    ? event.formSchema.length
    : 0;

  return (
    <div>
      <AdminPageHeader
        title={`Registration Form · ${event.title}`}
        description="Cấu hình Dynamic Form riêng cho từng sự kiện (JSONB form_schema)."
        actions={
          <Badge variant="secondary" className="font-mono-tabular">
            Phase 5 · {fieldCount} custom fields
          </Badge>
        }
      />

      <AdminEventTabs eventId={event.id} />

      <EmptyState
        icon={<FileSliders className="size-5" aria-hidden="true" />}
        title="Dynamic Form Builder sẽ triển khai ở Phase 5"
        description={`Sự kiện "${event.title}" hiện đang giữ nguyên cấu hình form_schema (${fieldCount} câu hỏi động) kèm 2 trường hệ thống bắt buộc (Họ và tên, Email).`}
      />
    </div>
  );
}
