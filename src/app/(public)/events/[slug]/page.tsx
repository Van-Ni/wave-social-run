import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Calendar, ExternalLink, MapPin } from "lucide-react";
import { EventCountdown } from "@/components/public/event-countdown";
import { Reveal } from "@/components/public/motion-primitives";
import { PublicRegistrationForm } from "@/components/public/public-registration-form";
import { RegistrationProgress } from "@/components/shared/registration-progress";
import { RegistrationStatusBadge } from "@/components/shared/registration-status-badge";
import { formatVietnamDate, formatVietnamDateTime } from "@/lib/date";
import { isValidLocationMapUrl } from "@/lib/events";
import {
  getPublicPublishedEventBySlug,
  listPublicPublishedEvents,
} from "@/services/registration.service";

export const dynamic = "force-dynamic";

interface EventDetailPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: EventDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const event = await getPublicPublishedEventBySlug(slug);
  if (!event) {
    return { title: "Không tìm thấy sự kiện" };
  }
  return {
    title: event.title,
    description: event.description.slice(0, 160) || event.location,
  };
}

export default async function EventDetailPage({
  params,
}: EventDetailPageProps) {
  const { slug } = await params;
  const event = await getPublicPublishedEventBySlug(slug);

  if (!event) {
    notFound();
  }

  const { upcoming, past } = await listPublicPublishedEvents();
  const otherEvents = [...upcoming, ...past]
    .filter((item) => item.slug !== event.slug)
    .slice(0, 2);
  const displayAvailability =
    event.remainingSlots <= 0 ? "SOLD_OUT" : event.registrationAvailability;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 md:py-12">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm font-semibold text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-4" />
          Quay lại trang chủ WAVE
        </Link>

        {otherEvents.length > 0 ? (
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            {otherEvents.map((item) => (
              <Link
                key={item.slug}
                href={`/events/${item.slug}`}
                className="font-mono-tabular rounded border border-border px-2 py-1 font-semibold text-foreground transition-colors hover:border-primary hover:text-primary"
              >
                {formatVietnamDate(item.eventDate)}
              </Link>
            ))}
          </div>
        ) : null}
      </div>

      <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
        <Reveal className="space-y-6 lg:col-span-7">
          <div className="space-y-4 border-b border-border pb-6">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="font-mono-tabular rounded bg-[var(--wave-tide)] px-2.5 py-1 text-xs font-bold uppercase tracking-[0.16em] text-white">
                {formatVietnamDate(event.eventDate)}
              </span>
              <RegistrationStatusBadge availability={displayAvailability} />
              <span className="font-mono-tabular rounded border border-border bg-muted px-2.5 py-0.5 text-xs font-semibold text-foreground">
                5KM
              </span>
            </div>

            <h1 className="text-3xl font-bold uppercase leading-tight tracking-tight text-foreground sm:text-4xl">
              {event.title}
            </h1>

            {event.description ? (
              <p className="whitespace-pre-line text-base leading-relaxed text-muted-foreground">
                {event.description}
              </p>
            ) : null}

            {!event.isPast ? (
              <EventCountdown
                targetDateUtc={event.eventDate}
                onDark={false}
                className="pt-2"
              />
            ) : null}
          </div>

          {/* Registration Progress (counts only — zero runner PII) */}
          <div className="rounded-lg border border-border bg-card p-5">
            <RegistrationProgress
              registered={event.registeredCount}
              capacity={event.capacity}
              availability={displayAvailability}
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-lg border border-border bg-card p-4">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <Calendar className="size-4 text-primary" aria-hidden="true" />
                Ngày &amp; giờ chạy
              </div>
              <p className="font-mono-tabular mt-2 text-base font-bold text-foreground">
                {formatVietnamDateTime(event.eventDate)}
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Múi giờ Việt Nam (Asia/Ho_Chi_Minh)
              </p>
            </div>

            <div className="rounded-lg border border-border bg-card p-4">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <MapPin className="size-4 text-primary" aria-hidden="true" />
                Địa điểm
              </div>
              <p className="mt-2 text-sm font-bold text-foreground">
                {event.location}
              </p>
              {event.locationMapUrl &&
              isValidLocationMapUrl(event.locationMapUrl) ? (
                <a
                  href={event.locationMapUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-primary underline-offset-4 hover:underline"
                >
                  <span>Mở chỉ đường trên Google Maps</span>
                  <ExternalLink
                    className="size-3.5 shrink-0"
                    aria-hidden="true"
                  />
                </a>
              ) : null}
            </div>
          </div>
        </Reveal>

        <Reveal delay={0.08} className="lg:sticky lg:top-22 lg:col-span-5">
          <PublicRegistrationForm
            event={event}
            idPrefix="event-reg"
            showDescription={false}
          />
        </Reveal>
      </div>
    </div>
  );
}
