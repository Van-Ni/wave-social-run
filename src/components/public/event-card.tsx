import Link from "next/link";
import { ArrowRight, Calendar, ExternalLink, MapPin } from "lucide-react";
import { EventBannerImage } from "@/components/shared/event-banner-image";
import { RegistrationStatusBadge } from "@/components/shared/registration-status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { formatVietnamDate, formatVietnamDateTime } from "@/lib/date";
import { isValidLocationMapUrl } from "@/lib/events";
import { cn } from "@/lib/utils";
import type { PublicEventDto } from "@/services/registration.service";

interface EventCardProps {
  event: PublicEventDto;
  className?: string;
}

export function EventCard({ event, className }: EventCardProps) {
  const displayAvailability =
    event.remainingSlots <= 0 ? "SOLD_OUT" : event.registrationAvailability;
  const isOpen = displayAvailability === "OPEN";

  return (
    <Card
      className={cn(
        "flex h-full flex-col justify-between gap-0 overflow-hidden border border-border bg-card py-0 shadow-none transition-colors hover:border-foreground/30",
        className,
      )}
    >
      <div>
        <EventBannerImage
          src={event.bannerUrl}
          alt={`Banner ${event.title}`}
          className="aspect-[16/9] border-b border-border"
        />
        <CardHeader className="space-y-3 border-b border-border p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono-tabular text-xs font-bold uppercase tracking-[0.16em] text-muted-foreground">
              {formatVietnamDate(event.eventDate)}
            </span>
            <RegistrationStatusBadge availability={displayAvailability} />
          </div>

          <h3 className="text-xl font-bold leading-snug tracking-tight text-foreground">
            <Link
              href={`/events/${event.slug}`}
              className="transition-colors hover:text-primary"
            >
              {event.title}
            </Link>
          </h3>

          <div className="flex flex-wrap gap-1.5">
            <span className="font-mono-tabular rounded border border-border bg-muted px-2 py-0.5 text-xs font-semibold text-foreground">
              5KM
            </span>
          </div>
        </CardHeader>

        <CardContent className="space-y-4 p-5">
          {event.description ? (
            <p className="line-clamp-2 text-sm leading-relaxed text-muted-foreground">
              {event.description}
            </p>
          ) : null}

          <div className="space-y-2 text-sm text-foreground/85">
            <div className="flex items-start gap-2.5">
              <Calendar
                aria-hidden="true"
                className="mt-0.5 size-4 shrink-0 text-primary"
              />
              <span className="font-mono-tabular text-xs sm:text-sm">
                {formatVietnamDateTime(event.eventDate)}
              </span>
            </div>
            <div className="flex items-start gap-2.5">
              <MapPin
                aria-hidden="true"
                className="mt-0.5 size-4 shrink-0 text-primary"
              />
              <div className="space-y-1">
                <span className="block text-xs sm:text-sm">
                  {event.location}
                </span>
                {event.locationMapUrl &&
                isValidLocationMapUrl(event.locationMapUrl) ? (
                  <a
                    href={event.locationMapUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-primary underline-offset-4 hover:underline"
                  >
                    <span>Google Maps</span>
                    <ExternalLink
                      className="size-3 shrink-0"
                      aria-hidden="true"
                    />
                  </a>
                ) : null}
              </div>
            </div>
          </div>
        </CardContent>
      </div>

      <CardFooter className="border-t border-border p-5">
        <Button
          asChild
          variant={isOpen ? "default" : "outline"}
          className="w-full"
        >
          <Link href={`/events/${event.slug}`}>
            {isOpen
              ? "Đăng ký tham gia"
              : displayAvailability === "SOLD_OUT"
                ? "Xem chi tiết · Đã đủ suất"
                : displayAvailability === "NOT_OPEN"
                  ? "Xem lịch mở đăng ký"
                  : "Xem chi tiết sự kiện"}
            <ArrowRight className="size-4" />
          </Link>
        </Button>
      </CardFooter>
    </Card>
  );
}
