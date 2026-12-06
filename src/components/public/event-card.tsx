import Link from "next/link";
import { ArrowRight, Calendar, MapPin } from "lucide-react";
import { RegistrationStatusBadge } from "@/components/shared/registration-status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { formatVietnamDate, formatVietnamDateTime } from "@/lib/date";
import { cn } from "@/lib/utils";
import type { PublicEventDto } from "@/services/registration.service";

interface EventCardProps {
  event: PublicEventDto;
  className?: string;
}

export function EventCard({ event, className }: EventCardProps) {
  const isOpen = event.registrationAvailability === "OPEN";

  return (
    <Card
      className={cn(
        "flex h-full flex-col justify-between gap-0 border border-border bg-card py-0 shadow-none transition-colors hover:border-foreground/30",
        className,
      )}
    >
      <div>
        <CardHeader className="space-y-3 border-b border-border p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono-tabular text-xs font-bold uppercase tracking-[0.16em] text-muted-foreground">
              {formatVietnamDate(event.eventDate)}
            </span>
            <RegistrationStatusBadge
              availability={event.registrationAvailability}
            />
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
                {formatVietnamDateTime(event.eventDate)} (ICT)
              </span>
            </div>
            <div className="flex items-start gap-2.5">
              <MapPin
                aria-hidden="true"
                className="mt-0.5 size-4 shrink-0 text-primary"
              />
              <span className="text-xs sm:text-sm">{event.location}</span>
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
              : event.registrationAvailability === "SOLD_OUT"
                ? "Xem chi tiết · Đã đủ suất"
                : event.registrationAvailability === "NOT_OPEN"
                  ? "Xem lịch mở đăng ký"
                  : "Xem chi tiết sự kiện"}
            <ArrowRight className="size-4" />
          </Link>
        </Button>
      </CardFooter>
    </Card>
  );
}
