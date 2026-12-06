"use client";

import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Ban, CalendarClock, CheckCircle2, Clock, Users } from "lucide-react";
import { toast } from "sonner";
import { useLandingLocale } from "@/components/public/landing-locale-provider";
import { WAVE_EASE } from "@/components/public/motion-primitives";
import { SuccessState } from "@/components/shared/status-states";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { formatVietnamDateTime } from "@/lib/date";
import type { MockEvent } from "@/lib/mock-data";

export function EventDetailFormPreview({ event }: { event: MockEvent }) {
  const { copy } = useLandingLocale();
  const r = copy.registration;

  const [submitted, setSubmitted] = useState(false);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [paceGroup, setPaceGroup] = useState("main");
  const [joinCoffee, setJoinCoffee] = useState(true);
  const [joinStretch, setJoinStretch] = useState(true);
  const [note, setNote] = useState("");

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    toast.success(r.successTitle, {
      description: `${r.successDescPrefix} ${event.title} ${r.successDescAt} ${formatVietnamDateTime(event.eventDateUtc)} (ICT).`,
    });
    setSubmitted(true);
  }

  return (
    <Card className="gap-0 border border-border bg-card py-0 shadow-none">
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 border-b border-border p-5 sm:p-6">
        <CardTitle className="text-lg font-bold tracking-tight">
          {r.cardTitlePrefix} · {event.edition}
        </CardTitle>
        <div className="flex items-center gap-1.5">
          {event.distances.map((distance) => (
            <span
              key={distance}
              className="font-mono-tabular rounded border border-[var(--wave-tide-border)] bg-[var(--wave-tide-soft)] px-2.5 py-0.5 text-xs font-bold text-primary"
            >
              {distance}
            </span>
          ))}
        </div>
      </CardHeader>

      <CardContent className="p-5 sm:p-6">
        <AnimatePresence mode="wait">
          {submitted ? (
            <motion.div
              key="submitted"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.25, ease: WAVE_EASE }}
            >
              <SuccessState
                title={r.successTitle}
                description={`${r.successDescPrefix} ${event.title} ${r.successDescAt} ${formatVietnamDateTime(event.eventDateUtc)} (ICT).`}
                action={
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setSubmitted(false)}
                  >
                    {r.registerAnother}
                  </Button>
                }
              />
            </motion.div>
          ) : event.availability === "SOLD_OUT" ? (
          <div className="space-y-5 rounded-lg border border-[var(--status-soldout-border)] bg-[var(--status-soldout-bg)]/60 p-5 text-center">
            <div className="mx-auto flex size-12 items-center justify-center rounded-full border border-[var(--status-soldout-border)] bg-background text-[var(--status-soldout-fg)]">
              <Users className="size-5" aria-hidden="true" />
            </div>
            <div className="space-y-1.5">
              <h3 className="text-lg font-bold text-foreground">
                {r.soldOutTitle}
              </h3>
              <p className="text-sm text-muted-foreground">{r.soldOutDesc}</p>
            </div>
            <Button type="button" disabled size="lg" className="w-full">
              {r.soldOutBtn}
            </Button>
          </div>
        ) : event.availability === "CLOSED" ? (
          <div className="space-y-5 rounded-lg border border-[var(--status-closed-border)] bg-[var(--status-closed-bg)]/70 p-5 text-center">
            <div className="mx-auto flex size-12 items-center justify-center rounded-full border border-[var(--status-closed-border)] bg-background text-[var(--status-closed-fg)]">
              <Ban className="size-5" aria-hidden="true" />
            </div>
            <div className="space-y-1.5">
              <h3 className="text-lg font-bold text-foreground">
                {r.closedTitle}
              </h3>
              <p className="text-sm text-muted-foreground">{r.closedDesc}</p>
            </div>
            <Button asChild variant="outline" size="lg" className="w-full">
              <Link href="/">{r.closedBtn}</Link>
            </Button>
          </div>
        ) : event.availability === "NOT_OPEN" ? (
          <div className="space-y-5 rounded-lg border border-[var(--status-notopen-border)] bg-[var(--status-notopen-bg)]/70 p-5 text-center">
            <div className="mx-auto flex size-12 items-center justify-center rounded-full border border-[var(--status-notopen-border)] bg-background text-[var(--status-notopen-fg)]">
              <CalendarClock className="size-5" aria-hidden="true" />
            </div>
            <div className="space-y-1.5">
              <h3 className="text-lg font-bold text-foreground">
                {r.notOpenTitle}
              </h3>
              <p className="text-sm text-muted-foreground">
                {r.notOpenDescPrefix}{" "}
                <span className="font-mono-tabular font-semibold text-foreground">
                  {formatVietnamDateTime(event.registrationOpenUtc)} (ICT)
                </span>
                .
              </p>
            </div>
            <Button type="button" disabled size="lg" className="w-full">
              <Clock className="size-4" />
              {r.notOpenBtn}
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="runner-full-name">
                {r.fullNameLabel} <span className="text-destructive">*</span>
              </Label>
              <Input
                id="runner-full-name"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder={r.fullNamePlaceholder}
                className="h-11"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="runner-email">
                {r.emailLabel} <span className="text-destructive">*</span>
              </Label>
              <Input
                id="runner-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={r.emailPlaceholder}
                className="h-11"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="runner-phone">
                {r.phoneLabel} <span className="text-destructive">*</span>
              </Label>
              <Input
                id="runner-phone"
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder={r.phonePlaceholder}
                className="h-11"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="runner-pace">
                {r.paceLabel} <span className="text-destructive">*</span>
              </Label>
              <Select value={paceGroup} onValueChange={setPaceGroup}>
                <SelectTrigger id="runner-pace" className="h-11 w-full">
                  <SelectValue placeholder={r.pacePlaceholder} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="fast">{r.paceOptions.fast}</SelectItem>
                  <SelectItem value="main">{r.paceOptions.main}</SelectItem>
                  <SelectItem value="party">{r.paceOptions.party}</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2.5">
              <Label>{r.activitiesLabel}</Label>
              <div className="space-y-2">
                <label className="flex cursor-pointer items-center gap-2.5 text-sm text-foreground">
                  <Checkbox
                    checked={joinStretch}
                    onCheckedChange={(checked) =>
                      setJoinStretch(checked === true)
                    }
                  />
                  <span>{r.activityStretch}</span>
                </label>
                <label className="flex cursor-pointer items-center gap-2.5 text-sm text-foreground">
                  <Checkbox
                    checked={joinCoffee}
                    onCheckedChange={(checked) =>
                      setJoinCoffee(checked === true)
                    }
                  />
                  <span>{r.activityCoffee}</span>
                </label>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="runner-note">{r.noteLabel}</Label>
              <Textarea
                id="runner-note"
                rows={3}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={r.notePlaceholder}
              />
            </div>

            <Button type="submit" size="lg" className="w-full">
              <CheckCircle2 className="size-4" />
              {r.submitButton}
            </Button>
          </form>
          )}
        </AnimatePresence>
      </CardContent>
    </Card>
  );
}
