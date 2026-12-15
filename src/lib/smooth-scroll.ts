"use client";

import { animate, type AnimationPlaybackControls } from "framer-motion";
import { WAVE_EASE } from "@/components/public/motion-primitives";

export const WAVE_SECTION_ARRIVED_EVENT = "wave:section-arrived";

const DEFAULT_NAVBAR_OFFSET = 64;

let activeScrollAnimation: AnimationPlaybackControls | null = null;

function dispatchArrival(sectionId: string) {
  window.dispatchEvent(
    new CustomEvent<{ id: string }>(WAVE_SECTION_ARRIVED_EVENT, {
      detail: { id: sectionId },
    }),
  );
}

export interface SmoothScrollOptions {
  offset?: number;
  hash?: string;
  arrivalSectionId?: string;
}

/**
 * Smoothly scrolls to a DOM element on the current page using Framer Motion's
 * cubic-bezier curve (`WAVE_EASE`), accounting for the sticky navbar height
 * and cancelling immediately if the user manually interacts with scroll.
 */
export function smoothScrollToElement(
  target: HTMLElement,
  options?: SmoothScrollOptions,
): void {
  if (typeof window === "undefined") return;

  if (activeScrollAnimation) {
    activeScrollAnimation.stop();
    activeScrollAnimation = null;
  }

  const offset = options?.offset ?? DEFAULT_NAVBAR_OFFSET;
  const maxScroll = Math.max(
    0,
    document.documentElement.scrollHeight - window.innerHeight,
  );
  const targetY = Math.max(
    0,
    Math.min(
      target.getBoundingClientRect().top + window.scrollY - offset,
      maxScroll,
    ),
  );

  if (options?.hash && window.location.hash !== options.hash) {
    window.history.replaceState(null, "", options.hash);
  }

  const prefersReducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;

  const startY = window.scrollY;
  const distance = Math.abs(targetY - startY);

  if (prefersReducedMotion || distance < 4) {
    window.scrollTo({ top: targetY, behavior: "instant" });
    if (options?.arrivalSectionId) {
      dispatchArrival(options.arrivalSectionId);
    }
    return;
  }

  const duration = Math.min(0.95, Math.max(0.45, distance / 1700));

  const cancelOnUserInteraction = () => {
    if (activeScrollAnimation) {
      activeScrollAnimation.stop();
      activeScrollAnimation = null;
    }
    cleanupListeners();
  };

  const cleanupListeners = () => {
    window.removeEventListener("wheel", cancelOnUserInteraction);
    window.removeEventListener("touchstart", cancelOnUserInteraction);
    window.removeEventListener("keydown", cancelOnUserInteraction);
  };

  window.addEventListener("wheel", cancelOnUserInteraction, { passive: true });
  window.addEventListener("touchstart", cancelOnUserInteraction, {
    passive: true,
  });
  window.addEventListener("keydown", cancelOnUserInteraction);

  activeScrollAnimation = animate(startY, targetY, {
    duration,
    ease: WAVE_EASE,
    onUpdate: (latest) => {
      window.scrollTo({ top: latest, behavior: "instant" });
    },
    onComplete: () => {
      cleanupListeners();
      activeScrollAnimation = null;
      if (options?.arrivalSectionId) {
        dispatchArrival(options.arrivalSectionId);
      }
    },
  });
}

/**
 * Smoothly scrolls to a section on the current page using Framer Motion's
 * cubic-bezier curve (`WAVE_EASE`), accounting for the sticky navbar height
 * and cancelling immediately if the user manually interacts with scroll.
 *
 * Returns `true` if the target section exists on the current page and scroll
 * was handled; returns `false` so cross-page links fall back to navigation.
 */
export function smoothScrollToSection(
  sectionId: string,
  options?: { offset?: number },
): boolean {
  if (typeof window === "undefined") return false;

  const target = document.getElementById(sectionId);
  if (!target) return false;

  smoothScrollToElement(target, {
    offset: options?.offset,
    hash: `#${sectionId}`,
    arrivalSectionId: sectionId,
  });

  return true;
}

