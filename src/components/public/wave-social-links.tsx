import { WAVE_BRAND } from "@/lib/wave-brand";
import { cn } from "@/lib/utils";

function InstagramIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069Zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073Zm0 5.838a6.162 6.162 0 1 0 0 12.324 6.162 6.162 0 0 0 0-12.324ZM12 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8Zm6.406-11.845a1.44 1.44 0 1 0 0 2.881 1.44 1.44 0 0 0 0-2.881Z" />
    </svg>
  );
}

function FacebookIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M24 12.073C24 5.405 18.627 0 12 0S0 5.405 0 12.073c0 6.026 4.388 11.022 10.125 11.927v-8.437H7.078v-3.49h3.047V9.413c0-3.025 1.792-4.697 4.533-4.697 1.312 0 2.686.236 2.686.236v2.971H15.83c-1.491 0-1.956.93-1.956 1.886v2.264h3.328l-.532 3.49h-2.796V24C19.612 23.095 24 18.1 24 12.073Z" />
    </svg>
  );
}

function WhatsAppIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M20.52 3.449A11.82 11.82 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.88 11.88 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.82 11.82 0 0 0-3.423-8.452ZM12.05 21.785h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.002-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.886 9.884Zm5.421-7.405c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51a11.67 11.67 0 0 0-.57-.01c-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347Z" />
    </svg>
  );
}

const SOCIAL_ITEMS = [
  {
    key: "instagram",
    label: WAVE_BRAND.social.instagram.label,
    href: WAVE_BRAND.social.instagram.href,
    icon: InstagramIcon,
    lightHoverClass:
      "hover:border-[#E1306C]/35 hover:bg-[#E1306C]/10 hover:text-[#E1306C]",
  },
  {
    key: "facebook",
    label: WAVE_BRAND.social.facebook.label,
    href: WAVE_BRAND.social.facebook.href,
    icon: FacebookIcon,
    lightHoverClass:
      "hover:border-[#1877F2]/35 hover:bg-[#1877F2]/10 hover:text-[#1877F2]",
  },
  {
    key: "whatsapp",
    label: WAVE_BRAND.social.whatsapp.label,
    href: WAVE_BRAND.social.whatsapp.href,
    icon: WhatsAppIcon,
    lightHoverClass:
      "hover:border-[#16A34A]/35 hover:bg-[#16A34A]/10 hover:text-[#16A34A]",
  },
] as const;

interface WaveSocialLinksProps {
  variant?: "on-dark" | "on-light";
  iconOnly?: boolean;
  className?: string;
}

export function WaveSocialLinks({
  variant = "on-light",
  iconOnly = true,
  className,
}: WaveSocialLinksProps) {
  return (
    <div
      aria-label="Kênh cộng đồng WAVE"
      className={cn("flex items-center gap-2", className)}
    >
      {SOCIAL_ITEMS.map((item) => {
        const Icon = item.icon;
        return (
          <a
            key={item.key}
            href={item.href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={item.label}
            title={item.label}
            className={cn(
              "inline-flex items-center justify-center rounded-full border transition-all duration-150 hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              iconOnly ? "size-9" : "h-9 gap-2 px-3.5 text-xs font-semibold",
              variant === "on-dark"
                ? "border-white/20 bg-white/10 text-white hover:border-white hover:bg-white hover:text-[var(--wave-ink)]"
                : cn(
                    "border-border bg-background text-foreground/80",
                    item.lightHoverClass,
                  ),
            )}
          >
            <Icon className="size-[17px] shrink-0" />
            {!iconOnly ? <span>{item.label}</span> : null}
          </a>
        );
      })}
    </div>
  );
}
