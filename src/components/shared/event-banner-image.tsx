"use client";

import { useState } from "react";
import { ImageOff } from "lucide-react";
import { isValidBannerUrl } from "@/lib/events";
import { cn } from "@/lib/utils";

interface EventBannerImageProps {
  src: string | null | undefined;
  alt: string;
  className?: string;
  imgClassName?: string;
  errorClassName?: string;
  /**
   * When true (for example inside Admin preview), displays a clear error notice
   * instead of hiding silently if the image URL cannot be loaded.
   */
  showErrorFallback?: boolean;
  priority?: boolean;
}

export function EventBannerImage({
  src,
  alt,
  className,
  imgClassName,
  errorClassName,
  showErrorFallback = false,
  priority = false,
}: EventBannerImageProps) {
  const normalizedSrc = src?.trim() ?? "";
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  if (!normalizedSrc || !isValidBannerUrl(normalizedSrc)) {
    return null;
  }

  const hasError = failedSrc === normalizedSrc;

  if (hasError) {
    if (!showErrorFallback) {
      return null;
    }

    return (
      <div
        role="status"
        className={cn(
          "flex items-center gap-2 rounded-lg border border-amber-300/80 bg-amber-50 px-3 py-2.5 text-xs text-amber-900",
          errorClassName,
        )}
      >
        <ImageOff className="size-4 shrink-0 text-amber-600" aria-hidden="true" />
        <span>
          Không thể tải ảnh từ URL này. Hãy kiểm tra lại đường dẫn ảnh công khai
          trực tiếp.
        </span>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "relative w-full overflow-hidden bg-muted",
        className,
      )}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- bannerUrl supports arbitrary admin-provided http(s) URLs outside next.config remotePatterns */}
      <img
        src={normalizedSrc}
        alt={alt}
        loading={priority ? "eager" : "lazy"}
        decoding="async"
        referrerPolicy="no-referrer"
        onError={() => setFailedSrc(normalizedSrc)}
        className={cn(
          "h-full w-full object-cover object-center",
          imgClassName,
        )}
      />
    </div>
  );
}
