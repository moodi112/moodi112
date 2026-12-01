/**
 * useInstallPrompt
 *
 * Captures the browser's `beforeinstallprompt` event so we can show a
 * custom "Add to Home Screen" banner instead of the default browser prompt.
 *
 * Strategy:
 *  - Tracks visit count in localStorage (increments on each mount)
 *  - Returns the deferred prompt only after 2+ visits (or immediately if
 *    the user has never dismissed)
 *  - Respects a 7-day snooze when the user dismisses the banner
 *  - Clears the prompt after the user accepts or permanently dismisses
 */

import { useEffect, useState } from "react";

const VISIT_KEY   = "oman-events-visit-count";
const SNOOZED_KEY = "oman-events-install-snoozed-until";
const DISMISSED_KEY = "oman-events-install-dismissed";
const COOKIE_CONSENT_KEY = "oman_events_cookie_consent"; // see components/CookieConsent.tsx

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export interface UseInstallPromptReturn {
  /** Whether the install banner should be shown (Android: native prompt available) */
  showPrompt: boolean;
  /**
   * Whether an install hint may be shown at all: 2nd+ visit, not dismissed or
   * snoozed, not installed, and the cookie question already answered (so the
   * two bottom banners never stack). iOS uses this for its manual hint.
   */
  eligible: boolean;
  /** Call this to trigger the native install dialog */
  triggerInstall: () => Promise<void>;
  /** Snooze for 7 days */
  snooze: () => void;
  /** Permanently dismiss (never show again) */
  dismiss: () => void;
  /** Whether the app is already installed (standalone mode) */
  isInstalled: boolean;
}

export function useInstallPrompt(): UseInstallPromptReturn {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [showPrompt, setShowPrompt] = useState(false);
  const [eligible, setEligible] = useState(false);

  const isInstalled =
    typeof window !== "undefined" &&
    (window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as any).standalone === true);

  useEffect(() => {
    if (isInstalled) return;
    let visits = 0;
    try {
      // Count a visit once per browser session, not once per page view.
      visits = Number(localStorage.getItem(VISIT_KEY) ?? "0");
      if (!sessionStorage.getItem(VISIT_KEY)) {
        visits += 1;
        localStorage.setItem(VISIT_KEY, String(visits));
        sessionStorage.setItem(VISIT_KEY, "1");
      }
      if (localStorage.getItem(DISMISSED_KEY) === "true") return;
      if (Date.now() < Number(localStorage.getItem(SNOOZED_KEY) ?? "0")) return;
      if (!localStorage.getItem(COOKIE_CONSENT_KEY)) return;
    } catch {
      return; // storage blocked: never nag
    }
    if (visits < 2) return;
    setEligible(true);

    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      setShowPrompt(true);
    };

    window.addEventListener("beforeinstallprompt", handler);

    // If the event was already fired before this component mounted (rare but possible),
    // we can't recover it — the banner just won't show until next page load.

    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, [isInstalled]);

  // Listen for app installed event to hide the banner
  useEffect(() => {
    const handler = () => setShowPrompt(false);
    window.addEventListener("appinstalled", handler);
    return () => window.removeEventListener("appinstalled", handler);
  }, []);

  const triggerInstall = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === "accepted") {
      setShowPrompt(false);
      setDeferredPrompt(null);
    }
  };

  const snooze = () => {
    try { localStorage.setItem(SNOOZED_KEY, String(Date.now() + 7 * 24 * 60 * 60 * 1000)); } catch {}
    setShowPrompt(false);
    setEligible(false);
  };

  const dismiss = () => {
    try { localStorage.setItem(DISMISSED_KEY, "true"); } catch {}
    setShowPrompt(false);
    setEligible(false);
  };

  return { showPrompt, eligible, triggerInstall, snooze, dismiss, isInstalled };
}
