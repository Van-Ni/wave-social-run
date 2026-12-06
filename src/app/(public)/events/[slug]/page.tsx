import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  Calendar,
  Check,
  Clock,
  ExternalLink,
  MapPin,
  Navigation,
} from "lucide-react";
import { EventCountdown } from "@/components/public/event-countdown";
import { EventDetailFormPreview } from "@/components/public/event-detail-form-preview";
import { Reveal } from "@/components/public/motion-primitives";
import { RegistrationStatusBadge } from "@/components/shared/registration-status-badge";
import { formatVietnamDateTime } from "@/lib/date";
import {
  getMockEventBySlug,
  getMockPublicEvents,
  type MockEvent,
} from "@/lib/mock-data";
import { getPublicEventBySlug } from "@/services/event.service";

export const dynamic = "force-dynamic";

interface EventDetailPageProps {
  params: Promise<{ slug: string }>;
}

async function resolvePublicEvent(slug: string): Promise<MockEvent | null> {
  const dbResult = await getPublicEventBySlug(slug);

  if (dbResult.kind === "draft") {
    return null;
  }

  if (dbResult.kind === "event") {
    const e = dbResult.event;
    const isPast = new Date(e.eventDate).getTime() < Date.now();
    return {
      id: e.id,
      slug: e.slug,
      edition: "WAVE RUN",
      title: e.title,
      shortDescription: e.description.slice(0, 180),
      description: e.description,
      distances: ["5KM"],
      location: e.location,
      meetingPoint: e.location,
      eventDateUtc: e.eventDate,
      registrationOpenUtc: e.registrationOpenAt,
      registrationCloseUtc: e.registrationCloseAt,
      capacity: 0,
      registeredCount: 0,
      remainingSlots: 0,
      status: e.status,
      registrationEnabled: e.registrationAvailability === "OPEN",
      availability: e.registrationAvailability,
      isPast,
      highlights: [],
    };
  }

  return getMockEventBySlug(slug) ?? null;
}

export async function generateMetadata({
  params,
}: EventDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const event = await resolvePublicEvent(slug);
  if (!event) {
    return { title: "Không tìm thấy sự kiện" };
  }
  return {
    title: event.title,
    description: event.shortDescription || event.location,
  };
}

export default async function EventDetailPage({
  params,
}: EventDetailPageProps) {
  const { slug } = await params;
  const event = await resolvePublicEvent(slug);

  if (!event) {
    notFound();
  }

  const otherPublicEvents = getMockPublicEvents().filter(
    (item) => item.slug !== event.slug,
  );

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

        {otherPublicEvents.length > 0 ? (
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            {otherPublicEvents.slice(0, 2).map((item) => (
              <Link
                key={item.slug}
                href={`/events/${item.slug}`}
                className="rounded border border-border px-2 py-1 font-mono-tabular font-semibold text-foreground transition-colors hover:border-primary hover:text-primary"
              >
                {item.edition}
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
                {event.edition}
              </span>
              <RegistrationStatusBadge availability={event.availability} />
              {event.distances.map((distance) => (
                <span
                  key={distance}
                  className="font-mono-tabular rounded border border-border bg-muted px-2.5 py-0.5 text-xs font-semibold text-foreground"
                >
                  {distance}
                </span>
              ))}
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
                targetDateUtc={event.eventDateUtc}
                onDark={false}
                className="pt-2"
              />
            ) : null}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-lg border border-border bg-card p-4">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <Calendar className="size-4 text-primary" aria-hidden="true" />
                Ngày &amp; giờ chạy
              </div>
              <p className="font-mono-tabular mt-2 text-base font-bold text-foreground">
                {formatVietnamDateTime(event.eventDateUtc)}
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
              {event.meetingPoint && event.meetingPoint !== event.location ? (
                <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Navigation className="size-3.5 shrink-0" aria-hidden="true" />
                  {event.meetingPoint}
                </p>
              ) : null}
              {event.mapUrl ? (
                <a
                  href={event.mapUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                >
                  Mở trên Google Maps
                  <ExternalLink className="size-3" />
                </a>
              ) : null}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-lg border border-border bg-[var(--wave-surface)] px-4 py-3 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <Clock className="size-3.5 text-primary" aria-hidden="true" />
              Mở đăng ký: {formatVietnamDateTime(event.registrationOpenUtc)}
            </span>
            <span>
              Đóng đăng ký: {formatVietnamDateTime(event.registrationCloseUtc)}
            </span>
          </div>

          {event.highlights.length > 0 ? (
            <div className="space-y-3 rounded-lg border border-border bg-card p-5">
              <h2 className="text-base font-bold uppercase tracking-tight text-foreground">
                Thông tin quan trọng
              </h2>
              <ul className="space-y-2.5 text-sm text-foreground/85">
                {event.highlights.map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-[var(--wave-tide-soft)] text-primary">
                      <Check className="size-3" aria-hidden="true" />
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </Reveal>

        <Reveal delay={0.08} className="lg:sticky lg:top-22 lg:col-span-5">
          <EventDetailFormPreview event={event} />
        </Reveal>
      </div>
    </div>
  );
}
