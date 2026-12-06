import Image from "next/image";
import { cn } from "@/lib/utils";

interface WaveLogoProps {
  variant?: "tide" | "white" | "dark" | "tile";
  size?: "sm" | "md" | "lg";
  className?: string;
  priority?: boolean;
}

const WORDMARK_SIZES = {
  sm: { width: 64, height: 25, className: "h-5 w-auto" },
  md: { width: 82, height: 32, className: "h-6 w-auto" },
  lg: { width: 112, height: 44, className: "h-9 w-auto" },
} as const;

const TILE_SIZES = {
  sm: { px: 32, className: "size-8 rounded-md" },
  md: { px: 40, className: "size-10 rounded-lg" },
  lg: { px: 52, className: "size-13 rounded-lg" },
} as const;

export function WaveLogo({
  variant = "tide",
  size = "md",
  className,
  priority = false,
}: WaveLogoProps) {
  if (variant === "tile") {
    const dim = TILE_SIZES[size];
    return (
      <Image
        src="/images/wave-foam-on-tide.png"
        alt="WAVE Running Club"
        width={dim.px}
        height={dim.px}
        priority={priority}
        className={cn(dim.className, "shrink-0 object-cover", className)}
      />
    );
  }

  const srcMap = {
    tide: "/images/wave-wordmark-tide.png",
    white: "/images/wave-wordmark-white.png",
    dark: "/images/wave-wordmark-dark.png",
  } as const;

  const dim = WORDMARK_SIZES[size];

  return (
    <Image
      src={srcMap[variant]}
      alt="WAVE Running Club"
      width={dim.width}
      height={dim.height}
      priority={priority}
      className={cn(dim.className, "shrink-0 select-none", className)}
    />
  );
}

