import type { Metadata } from "next";
import { PublicEventsCatalog } from "@/components/public/public-events-catalog";
import { listPublicPublishedEvents } from "@/services/registration.service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Danh sách sự kiện",
  description:
    "Lịch các buổi chạy WAVE Social Run sắp diễn ra và lưu trữ những kỳ chạy trước.",
};

export default async function PublicEventsPage() {
  const { upcoming, past } = await listPublicPublishedEvents();
  const events = [...upcoming, ...past];

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 md:py-14">
      <div className="mb-8 space-y-2">
        <p className="font-mono-tabular text-xs font-bold uppercase tracking-[0.2em] text-primary">
          WAVE Social Run Schedule
        </p>
        <h1 className="text-3xl font-bold uppercase tracking-tight text-foreground sm:text-4xl">
          Tất cả sự kiện
        </h1>
        <p className="max-w-2xl text-sm text-muted-foreground sm:text-base">
          Chọn buổi chạy sắp tới để xem lịch trình và đăng ký tham gia cùng cộng
          đồng WAVE Đà Nẵng.
        </p>
      </div>

      <PublicEventsCatalog events={events} />
    </div>
  );
}
