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

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export interface UseInstallPromptReturn {
  /** Whether the install banner should be shown */
  showPrompt: boolean;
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

  const isInstalled =
    typeof window !== "undefined" &&
    (window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as any).standalone === true);

  useEffect(() => {
    if (isInstalled) return;

    // Increment visit count
    const visits = Number(localStorage.getItem(VISIT_KEY) ?? "0") + 1;
    localStorage.setItem(VISIT_KEY, String(visits));

    // Check if permanently dismissed
    if (localStorage.getItem(DISMISSED_KEY) === "true") return;

    // Check snooze
    const snoozedUntil = Number(localStorage.getItem(SNOOZED_KEY) ?? "0");
    if (Date.now() < snoozedUntil) return;

    const handler = (e: Event) => {
      e.preventDefault();
      const promptEvent = e as BeforeInstallPromptEvent;
      setDeferredPrompt(promptEvent);
      // Show banner only on 2nd visit or later
      if (visits >= 2) {
        setShowPrompt(true);
      }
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
    localStorage.setItem(SNOOZED_KEY, String(Date.now() + 7 * 24 * 60 * 60 * 1000));
    setShowPrompt(false);
  };

  const dismiss = () => {
    localStorage.setItem(DISMISSED_KEY, "true");
    setShowPrompt(false);
  };

  return { showPrompt, triggerInstall, snooze, dismiss, isInstalled };
}
