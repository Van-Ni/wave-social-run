import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Reveal } from "@/components/public/motion-primitives";
import { WaveLogo } from "@/components/shared/wave-logo";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
} from "@/components/ui/card";

interface AdminAuthShellProps {
  title: string;
  description: string;
  children: ReactNode;
  footer?: ReactNode;
}

export function AdminAuthShell({
  title,
  description,
  children,
  footer,
}: AdminAuthShellProps) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[var(--wave-surface)] px-4 py-12">
      <Reveal className="w-full max-w-md space-y-6">
        <div className="flex flex-col items-center text-center">
          <Link href="/" aria-label="WAVE Hub Trang chủ">
            <WaveLogo variant="tile" size="lg" priority />
          </Link>
          <p className="font-mono-tabular mt-3 text-xs font-bold uppercase tracking-[0.2em] text-muted-foreground">
            WAVE Hub · Admin Access
          </p>
        </div>

        <Card className="gap-0 border border-border bg-card py-0 shadow-none">
          <CardHeader className="space-y-1.5 border-b border-border p-6">
            <h1 className="text-xl font-bold leading-none tracking-tight">
              {title}
            </h1>
            <CardDescription>{description}</CardDescription>
          </CardHeader>
          <CardContent className="p-6">{children}</CardContent>
        </Card>

        {footer ? (
          <div className="text-center text-sm text-muted-foreground">
            {footer}
          </div>
        ) : null}

        <div className="text-center">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="size-3.5" />
            Quay lại trang công khai WAVE
          </Link>
        </div>
      </Reveal>
    </main>
  );
}
