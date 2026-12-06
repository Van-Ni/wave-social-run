import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Reveal } from "@/components/public/motion-primitives";
import { WaveLogo } from "@/components/shared/wave-logo";
import { Button } from "@/components/ui/button";

export default function NotFoundPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-background px-6 py-16 text-center">
      <Reveal className="flex flex-col items-center">
        <WaveLogo variant="tide" size="lg" />
        <p className="font-mono-tabular mt-6 text-xs font-bold uppercase tracking-[0.2em] text-primary">
          404 · Not Found
        </p>
        <h1 className="mt-2 text-3xl font-bold uppercase tracking-tight text-foreground sm:text-4xl">
          Không tìm thấy trang hoặc sự kiện
        </h1>
        <p className="mt-3 max-w-md text-sm text-muted-foreground">
          Đường dẫn bạn truy cập không tồn tại hoặc sự kiện chưa được công khai.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Button asChild>
            <Link href="/">
              <ArrowLeft className="size-4" />
              Về trang chủ WAVE
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/events">Xem danh sách sự kiện</Link>
          </Button>
        </div>
      </Reveal>
    </main>
  );
}
