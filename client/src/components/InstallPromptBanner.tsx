/**
 * InstallPromptBanner
 *
 * A slide-up banner at the bottom of the screen prompting the user to
 * install OmanEvents as a PWA home-screen app.
 *
 * Shown on Android Chrome/Edge after the 2nd visit (via useInstallPrompt).
 * iOS users see a manual instruction (Safari share → Add to Home Screen).
 * Already-installed users never see this banner.
 */

import { Smartphone, X, Download } from "lucide-react";
import { useInstallPrompt } from "@/hooks/useInstallPrompt";

export default function InstallPromptBanner() {
  const { showPrompt, eligible, triggerInstall, snooze, dismiss, isInstalled } = useInstallPrompt();

  // Detect iOS (no beforeinstallprompt, but can still be installed via Safari)
  const isIOS =
    typeof navigator !== "undefined" &&
    /iphone|ipad|ipod/i.test(navigator.userAgent) &&
    !(window as any).MSStream;

  const isInStandaloneMode =
    typeof window !== "undefined" &&
    (window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as any).standalone === true);

  // Show iOS hint only if on iOS Safari and not yet installed
  const showIOSHint = eligible && isIOS && !isInStandaloneMode && !isInstalled;

  if (!showPrompt && !showIOSHint) return null;

  return (
    <div
      className="fixed bottom-0 left-0 right-0 z-[60] p-4 pointer-events-none"
      aria-live="polite"
    >
      <div
        className="max-w-lg mx-auto bg-secondary border border-white/10 rounded-2xl shadow-2xl p-4 pointer-events-auto
                   animate-in slide-in-from-bottom-4 duration-300"
      >
        <div className="flex items-start gap-4">
          {/* Icon */}
          <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
            <Smartphone className="w-6 h-6 text-primary" />
          </div>

          {/* Content */}
          <div className="flex-1 min-w-0">
            <p className="text-white font-bold text-sm leading-tight">
              Add OmanEvents to your home screen
            </p>
            <p className="text-white/50 text-xs mt-1 leading-relaxed">
              {showIOSHint
                ? "Tap the Share button in Safari, then choose \"Add to Home Screen\" for the best experience."
                : "Install the app for faster access, offline browsing, and reliable push notifications."}
            </p>

            {/* Action buttons */}
            {!showIOSHint && (
              <div className="flex gap-2 mt-3">
                <button
                  onClick={triggerInstall}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-black text-xs font-bold hover:opacity-90 transition-opacity"
                >
                  <Download className="w-3.5 h-3.5" />
                  Install
                </button>
                <button
                  onClick={snooze}
                  className="px-4 py-2 rounded-xl border border-white/10 text-white/50 text-xs hover:text-white/80 hover:border-white/20 transition-colors"
                >
                  Later
                </button>
              </div>
            )}

            {/* iOS: just a dismiss */}
            {showIOSHint && (
              <button
                onClick={dismiss}
                className="mt-3 text-xs text-white/30 hover:text-white/60 transition-colors"
              >
                Don&apos;t show again
              </button>
            )}
          </div>

          {/* Close */}
          <button
            onClick={snooze}
            className="text-white/30 hover:text-white/60 transition-colors shrink-0 mt-0.5"
            aria-label="Dismiss install prompt"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
