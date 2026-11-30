/**
 * PushOptIn — browser push notification opt-in banner / toggle.
 *
 * Renders a compact card that:
 *  1. Checks if the browser supports push notifications.
 *  2. Requests Notification permission when the user clicks "Enable".
 *  3. Subscribes to the VAPID push endpoint via the tRPC push.subscribe mutation.
 *  4. Shows a "Disable" toggle when already subscribed.
 *
 * NOTE: useLanguage() returns { language, setLanguage, t: Translations, isRTL }
 *       where `t` is the Translations object — access keys as t.push_banner_title,
 *       NOT as t("push_banner_title").
 */
import { useState, useEffect } from "react";
import { Bell, BellOff, Loader2 } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import { useLanguage } from "@/contexts/LanguageContext";

const VAPID_PUBLIC_KEY = import.meta.env.VITE_VAPID_PUBLIC_KEY ?? "";

function urlBase64ToUint8Array(base64String: string): ArrayBuffer {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = atob(base64);
  const arr = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; i++) arr[i] = rawData.charCodeAt(i);
  return arr.buffer;
}

interface PushOptInProps {
  /** Compact inline variant (for ticket cards) vs full banner */
  variant?: "banner" | "inline";
}

export function PushOptIn({ variant = "banner" }: PushOptInProps) {
  const { t } = useLanguage();
  const utils = trpc.useUtils();

  const [supported, setSupported] = useState(false);
  const [permissionState, setPermissionState] = useState<NotificationPermission>("default");
  const [loading, setLoading] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  const { data: statusData, isLoading: statusLoading } = trpc.push.status.useQuery(undefined, {
    retry: false,
  });

  const subscribeMutation = trpc.push.subscribe.useMutation({
    onSuccess: () => {
      utils.push.status.invalidate();
      toast.success(t.push_enabled_title, { description: t.push_enabled_desc });
    },
    onError: (err) => {
      toast.error(t.push_error_title, { description: err.message });
    },
  });

  const unsubscribeMutation = trpc.push.unsubscribe.useMutation({
    onSuccess: () => {
      utils.push.status.invalidate();
      toast.success(t.push_disabled_title, { description: t.push_disabled_desc });
    },
  });

  useEffect(() => {
    const ok =
      "Notification" in window &&
      "serviceWorker" in navigator &&
      "PushManager" in window;
    setSupported(ok);
    if (ok) setPermissionState(Notification.permission);
  }, []);

  if (!supported || dismissed || statusLoading) return null;

  // Already subscribed — show active toggle
  if (statusData?.subscribed) {
    return (
      <button
        onClick={async () => {
          setLoading(true);
          try {
            const reg = await navigator.serviceWorker.ready;
            const sub = await reg.pushManager.getSubscription();
            if (sub) await sub.unsubscribe();
            await unsubscribeMutation.mutateAsync();
          } finally {
            setLoading(false);
          }
        }}
        disabled={loading}
        className="flex items-center gap-1.5 text-xs text-emerald-400 hover:text-emerald-300 transition-colors"
        aria-label={t.push_disable_label}
      >
        {loading ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
        ) : (
          <Bell className="w-3.5 h-3.5" />
        )}
        <span>{t.push_active_label}</span>
      </button>
    );
  }

  // Denied — nothing to show
  if (permissionState === "denied") return null;

  const handleEnable = async () => {
    setLoading(true);
    try {
      // 1. Request permission
      const permission = await Notification.requestPermission();
      setPermissionState(permission);
      if (permission !== "granted") {
        toast.error(t.push_permission_denied);
        return;
      }

      // 2. Wait for service worker to be ready
      const reg = await navigator.serviceWorker.ready;

      // 3. Subscribe to push
      const sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY),
      });

      const json = sub.toJSON();
      const keys = json.keys as { p256dh: string; auth: string } | undefined;
      if (!sub.endpoint || !keys?.p256dh || !keys?.auth) {
        throw new Error("Push subscription missing keys");
      }

      await subscribeMutation.mutateAsync({
        endpoint: sub.endpoint,
        p256dh: keys.p256dh,
        auth: keys.auth,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      toast.error(t.push_error_title, { description: msg });
    } finally {
      setLoading(false);
    }
  };

  if (variant === "inline") {
    return (
      <button
        onClick={handleEnable}
        disabled={loading}
        className="flex items-center gap-1.5 text-xs text-white/50 hover:text-white/80 transition-colors"
        aria-label={t.push_enable_label}
      >
        {loading ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
        ) : (
          <BellOff className="w-3.5 h-3.5" />
        )}
        <span>{t.push_enable_short}</span>
      </button>
    );
  }

  // Banner variant
  return (
    <div className="relative bg-gradient-to-r from-teal-900/60 to-teal-800/40 border border-teal-700/50 rounded-xl p-4 flex items-start gap-4">
      <div className="flex-shrink-0 w-10 h-10 rounded-full bg-teal-700/50 flex items-center justify-center">
        <Bell className="w-5 h-5 text-teal-300" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-white">{t.push_banner_title}</p>
        <p className="text-xs text-white/60 mt-0.5">{t.push_banner_desc}</p>
      </div>
      <div className="flex items-center gap-2 flex-shrink-0">
        <button
          onClick={() => setDismissed(true)}
          className="text-xs text-white/40 hover:text-white/70 transition-colors"
          aria-label="Dismiss"
        >
          {t.push_dismiss}
        </button>
        <button
          onClick={handleEnable}
          disabled={loading}
          className="flex items-center gap-1.5 bg-teal-600 hover:bg-teal-500 text-white text-xs font-semibold px-3 py-1.5 rounded-lg transition-colors disabled:opacity-50"
        >
          {loading && <Loader2 className="w-3 h-3 animate-spin" />}
          {t.push_enable_label}
        </button>
      </div>
    </div>
  );
}
