import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AdminEventTabs } from "@/components/admin/admin-event-tabs";
import { FormBuilder } from "@/components/forms/form-builder";
import { requireAdminPage } from "@/lib/auth";
import { AppError } from "@/lib/errors";
import { getEventForm } from "@/services/form.service";

export const metadata: Metadata = {
  title: "Registration Form Builder",
};

interface AdminEventFormPageProps {
  params: Promise<{ id: string }>;
}

export default async function AdminEventFormBuilderPage({
  params,
}: AdminEventFormPageProps) {
  await requireAdminPage();
  const { id } = await params;

  let initialData;
  try {
    initialData = await getEventForm(id);
  } catch (error) {
    if (error instanceof AppError && error.status === 404) {
      notFound();
    }
    throw error;
  }

  return (
    <div>
      <AdminEventTabs eventId={initialData.event.id} />
      <FormBuilder initialData={initialData} />
    </div>
  );
}
