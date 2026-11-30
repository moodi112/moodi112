import { useState, useEffect } from "react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Cookie, X, ShieldCheck } from "lucide-react";

const CONSENT_KEY = "oman_events_cookie_consent";

type ConsentState = "accepted" | "declined" | null;

export function useCookieConsent() {
  const [consent, setConsent] = useState<ConsentState>(() => {
    try {
      return (localStorage.getItem(CONSENT_KEY) as ConsentState) ?? null;
    } catch {
      return null;
    }
  });

  const accept = () => {
    localStorage.setItem(CONSENT_KEY, "accepted");
    setConsent("accepted");
  };

  const decline = () => {
    localStorage.setItem(CONSENT_KEY, "declined");
    setConsent("declined");
  };

  return { consent, accept, decline };
}

export default function CookieConsent() {
  const { consent, accept, decline } = useCookieConsent();
  const [visible, setVisible] = useState(false);

  // Delay appearance slightly so it doesn't flash on first paint
  useEffect(() => {
    if (consent === null) {
      const timer = setTimeout(() => setVisible(true), 800);
      return () => clearTimeout(timer);
    }
  }, [consent]);

  if (!visible || consent !== null) return null;

  return (
    <div
      role="dialog"
      aria-label="Cookie consent"
      aria-live="polite"
      className="fixed bottom-0 left-0 right-0 z-50 p-4 md:p-6 animate-in slide-in-from-bottom-4 duration-300"
    >
      <div className="max-w-5xl mx-auto bg-card border border-border rounded-2xl shadow-2xl p-5 md:p-6">
        <div className="flex flex-col md:flex-row gap-4 md:items-center">
          {/* Icon + text */}
          <div className="flex gap-3 flex-1 min-w-0">
            <div className="flex-shrink-0 mt-0.5">
              <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center">
                <Cookie className="w-5 h-5 text-primary" />
              </div>
            </div>
            <div className="min-w-0">
              <p className="font-semibold text-foreground text-sm mb-1 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-500 flex-shrink-0" />
                We value your privacy
              </p>
              <p className="text-muted-foreground text-sm leading-relaxed">
                We use cookies to improve your experience, analyse site traffic, and personalise content — in accordance with{" "}
                <strong>Oman's Personal Data Protection Law (Royal Decree No. 6/2022)</strong>.
                You can accept all cookies or decline non-essential ones. Learn more in our{" "}
                <Link
                  href="/policies/privacy"
                  className="text-primary underline underline-offset-2 hover:text-primary/80 transition-colors"
                >
                  Privacy Policy
                </Link>
                .
              </p>
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-col sm:flex-row gap-2 flex-shrink-0 md:ml-4">
            <Button
              variant="outline"
              size="sm"
              onClick={decline}
              className="text-muted-foreground hover:text-foreground"
            >
              <X className="w-4 h-4 mr-1.5" />
              Decline
            </Button>
            <Button
              size="sm"
              onClick={accept}
              className="bg-primary text-primary-foreground hover:bg-primary/90"
            >
              <Cookie className="w-4 h-4 mr-1.5" />
              Accept All Cookies
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
