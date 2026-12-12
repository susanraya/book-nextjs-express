"use client";

// AC-008 / NFR-003: a signed-out or expired-session visitor is shown or redirected to the
// sign-in page and never sees a protected screen or its data, no matter which route they
// land on. `RootLayout` is the one place every route renders through, so the guard lives
// here: it asks the server whether the session is still good (GET /me) on mount and on every
// route change, and the layout withholds the protected screen's children until that answer
// comes back positive.

import * as React from "react";

import { api } from "@/api/client";
import { clearSessionToken, getSessionToken } from "@/lib/api";

export type AuthGuardStatus = "checking" | "authenticated" | "signed-out";

export interface AuthGuardState {
  status: AuthGuardStatus;
}

/**
 * Calls GET /me and reports whether the current visitor has a valid session.
 * Re-runs whenever `routeKey` changes, so a route change re-checks the session
 * instead of trusting a stale result from an earlier page.
 */
export function useAuthGuard(routeKey: string): AuthGuardState {
  const [status, setStatus] = React.useState<AuthGuardStatus>("checking");

  React.useEffect(() => {
    let cancelled = false;

    // No token stored at all: no need to round-trip to the server to learn
    // we are signed out.
    if (!getSessionToken()) {
      setStatus("signed-out");
      return () => {
        cancelled = true;
      };
    }

    setStatus("checking");

    api
      .GET("/me")
      .then(({ data, error }) => {
        if (cancelled) return;
        if (error || !data) {
          clearSessionToken();
          setStatus("signed-out");
          return;
        }
        setStatus("authenticated");
      })
      .catch(() => {
        if (cancelled) return;
        clearSessionToken();
        setStatus("signed-out");
      });

    return () => {
      cancelled = true;
    };
  }, [routeKey]);

  return { status };
}
