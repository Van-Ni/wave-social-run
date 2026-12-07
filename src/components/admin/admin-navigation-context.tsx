"use client";

import { createContext, useContext } from "react";

interface AdminNavigationContextValue {
  /**
   * Immediately displays the route-matched skeleton & top loading bar for a
   * programmatic navigation (e.g. `router.push(...)` after creating/duplicating an event).
   */
  startNavigation: (href: string) => void;
  /**
   * Destination pathname currently being navigated to, or null when idle.
   */
  pendingPath: string | null;
}

const noop = () => {};

export const AdminNavigationContext =
  createContext<AdminNavigationContextValue>({
    startNavigation: noop,
    pendingPath: null,
  });

export function useAdminNavigation(): AdminNavigationContextValue {
  return useContext(AdminNavigationContext);
}

