import {
  CheckCircle2,
  XCircle,
  AlertCircle,
  RefreshCw,
  Shield,
  CreditCard,
  Clock,
  ExternalLink,
  Key,
  Zap,
  Info,
} from "lucide-react";
import Navigation from "../../components/Navigation";
import Footer from "../../components/Footer";
import { trpc } from "../../lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { useLocation } from "wouter";

// ─── Status Badge ─────────────────────────────────────────────────────────────

function StatusBadge({
  ok,
  label,
  variant = "boolean",
}: {
  ok: boolean;
  label: string;
  variant?: "boolean" | "optional";
}) {
  const colorClass =
    variant === "optional"
      ? "bg-white/10 text-white/50 border-white/10"
      : ok
      ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/20"
      : "bg-red-500/15 text-red-400 border-red-500/20";

  const Icon =
    variant === "optional"
      ? Info
      : ok
      ? CheckCircle2
      : XCircle;

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${colorClass}`}
    >
      <Icon className="w-3 h-3" />
      {label}
    </span>
  );
}

// ─── Mode Badge ───────────────────────────────────────────────────────────────

function ModeBadge({ mode }: { mode: string }) {
  const isLive = mode === "live";
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-bold border ${
        isLive
          ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/30"
          : "bg-amber-500/20 text-amber-300 border-amber-500/30"
      }`}
    >
      <Zap className="w-4 h-4" />
      {isLive ? "LIVE" : mode.toUpperCase()}
    </span>
  );
}

// ─── Health Row ───────────────────────────────────────────────────────────────

function HealthRow({
  icon,
  label,
  ok,
  okLabel,
  failLabel,
  note,
  optional,
}: {
  icon: React.ReactNode;
  label: string;
  ok: boolean;
  okLabel: string;
  failLabel: string;
  note?: string;
  optional?: boolean;
}) {
  return (
    <div className="flex items-start justify-between py-4 border-b border-white/5 last:border-0">
      <div className="flex items-start gap-3">
        <div className="mt-0.5 text-white/40">{icon}</div>
        <div>
          <p className="text-sm font-medium text-white/90">{label}</p>
          {note && <p className="text-xs text-white/40 mt-0.5">{note}</p>}
        </div>
      </div>
      {optional ? (
        <StatusBadge ok={ok} label={ok ? okLabel : failLabel} variant="optional" />
      ) : (
        <StatusBadge ok={ok} label={ok ? okLabel : failLabel} />
      )}
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function AdminPaymentHealth() {
  const { user, isAuthenticated } = useAuth();
  const [, navigate] = useLocation();

  const { data, isLoading, error, refetch, isFetching } =
    trpc.admin.paymentHealth.useQuery(undefined, {
      refetchInterval: 30_000,
      enabled: isAuthenticated && user?.role === "admin",
    });

  // Auth guard
  if (isAuthenticated && (!user || user.role !== "admin")) {
    navigate("/");
    return null;
  }

  const lastVerified = data?.lastVerifiedAt
    ? new Date(data.lastVerifiedAt).toLocaleString()
    : null;

  // Health is determined by mode + keys only — webhook secret is optional
  const isHealthy = !!(data?.thawaniConfigured);
  const isLive = data?.thawaniMode === "live";

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white">
      <Navigation />

      <main className="max-w-3xl mx-auto px-4 py-12">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold text-white">Payment Health</h1>
            <p className="text-sm text-white/50 mt-1">
              Live status of payment gateway configuration for omanevents.live
            </p>
          </div>
          <button
            onClick={() => refetch()}
            disabled={isFetching}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-white/5 hover:bg-white/10 text-sm text-white/70 border border-white/10 transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${isFetching ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>

        {/* Loading */}
        {isLoading && (
          <div className="flex items-center justify-center py-20 text-white/40">
            <RefreshCw className="w-5 h-5 animate-spin mr-2" />
            Checking payment gateway status…
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="flex items-center gap-3 p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
            <AlertCircle className="w-5 h-5 shrink-0" />
            Failed to load health data. Make sure you are logged in as admin.
          </div>
        )}

        {/* Health Data */}
        {data && (
          <div className="space-y-6">
            {/* Overall status banner */}
            <div
              className={`flex items-center gap-4 p-5 rounded-2xl border ${
                isHealthy
                  ? "bg-emerald-500/10 border-emerald-500/20"
                  : "bg-red-500/10 border-red-500/20"
              }`}
            >
              {isHealthy ? (
                <CheckCircle2 className="w-8 h-8 text-emerald-400 shrink-0" />
              ) : (
                <XCircle className="w-8 h-8 text-red-400 shrink-0" />
              )}
              <div className="flex-1">
                <p className={`font-semibold ${isHealthy ? "text-emerald-300" : "text-red-300"}`}>
                  {isHealthy
                    ? isLive
                      ? "Live — Healthy. Real OMR payments are being accepted."
                      : "Sandbox — Healthy. Switch to live mode to accept real payments."
                    : "Payment gateway needs attention — check keys below."}
                </p>
                <p className="text-xs text-white/50 mt-0.5">
                  Auto-refreshes every 30 seconds · Last checked {new Date().toLocaleTimeString()}
                </p>
              </div>
              <ModeBadge mode={data.thawaniMode} />
            </div>

            {/* Verification model explanation */}
            <div className="rounded-2xl bg-white/[0.03] border border-white/10 p-5">
              <div className="flex items-start gap-3">
                <Info className="w-5 h-5 text-[#00b4d8] shrink-0 mt-0.5" />
                <div>
                  <h3 className="font-semibold text-white mb-1">Polling-Based Verification</h3>
                  <p className="text-sm text-white/60 leading-relaxed">
                    OmanEvents uses <strong className="text-white/80">polling-based payment verification</strong> — not webhooks.
                    After Thawani redirects the customer to <code className="bg-white/10 px-1 rounded text-[#00b4d8]">/payment/success</code>,
                    the backend queries Thawani's API directly to read <code className="bg-white/10 px-1 rounded">payment_status</code>.
                    An order is only confirmed when the backend receives <code className="bg-white/10 px-1 rounded">payment_status === "paid"</code>.
                    Browser redirect alone never confirms an order.
                  </p>
                  <p className="text-sm text-white/50 mt-2 leading-relaxed">
                    <strong className="text-white/70">Trade-off:</strong> This model is simpler and works well at current volume.
                    The main risk is a dropped redirect — if a customer closes the browser before the success page loads,
                    the order stays <code className="bg-white/10 px-1 rounded">pending</code>.
                    Use Admin → Orders to monitor and manually re-verify any stuck pending orders.
                    Webhooks can be added alongside polling when ticket volume grows.
                  </p>
                </div>
              </div>
            </div>

            {/* Thawani section */}
            <div className="rounded-2xl bg-white/[0.03] border border-white/10 overflow-hidden">
              <div className="flex items-center gap-3 px-5 py-4 border-b border-white/10">
                <CreditCard className="w-5 h-5 text-[#00b4d8]" />
                <h2 className="font-semibold text-white">Thawani Pay</h2>
              </div>
              <div className="px-5">
                <HealthRow
                  icon={<Key className="w-4 h-4" />}
                  label="Secret Key"
                  ok={data.secretKeySet}
                  okLabel="Configured"
                  failLabel="Missing"
                  note="THAWANI_SECRET_KEY — server-side only, never exposed to browser"
                />
                <HealthRow
                  icon={<Key className="w-4 h-4" />}
                  label="Publishable Key"
                  ok={data.publishableKeySet}
                  okLabel="Configured"
                  failLabel="Missing"
                  note="THAWANI_PUBLISHABLE_KEY — used to build the checkout redirect URL"
                />
                <HealthRow
                  icon={<Shield className="w-4 h-4" />}
                  label="Webhook Secret"
                  ok={data.webhookSecretSet}
                  okLabel="Configured"
                  failLabel="Optional / unused"
                  note="THAWANI_WEBHOOK_SECRET — not required for the current polling-based flow. Leave empty."
                  optional={!data.webhookSecretSet}
                />
                <HealthRow
                  icon={<Zap className="w-4 h-4" />}
                  label="Gateway Ready"
                  ok={data.thawaniConfigured}
                  okLabel="Ready"
                  failLabel="Not configured"
                  note="Requires Secret Key + Publishable Key. Webhook secret is not required."
                />
              </div>
            </div>

            {/* PayPal section */}
            <div className="rounded-2xl bg-white/[0.03] border border-white/10 overflow-hidden">
              <div className="flex items-center gap-3 px-5 py-4 border-b border-white/10">
                <CreditCard className="w-5 h-5 text-blue-400" />
                <h2 className="font-semibold text-white">PayPal</h2>
              </div>
              <div className="px-5">
                <HealthRow
                  icon={<Key className="w-4 h-4" />}
                  label="PayPal Integration"
                  ok={data.paypalConfigured}
                  okLabel="Configured"
                  failLabel="Not configured"
                  note="PAYPAL_CLIENT_ID and PAYPAL_CLIENT_SECRET must be set to enable PayPal checkout"
                />
              </div>
            </div>

            {/* Verification activity */}
            <div className="rounded-2xl bg-white/[0.03] border border-white/10 overflow-hidden">
              <div className="flex items-center gap-3 px-5 py-4 border-b border-white/10">
                <Clock className="w-5 h-5 text-purple-400" />
                <h2 className="font-semibold text-white">Verification Activity</h2>
              </div>
              <div className="px-5 py-4">
                <div className="flex items-center gap-3">
                  <Clock className="w-4 h-4 text-white/40" />
                  <div>
                    <p className="text-sm text-white/70">Last successful payment verification (polling)</p>
                    <p className="text-sm font-medium text-white mt-0.5">
                      {lastVerified ?? (
                        <span className="text-white/40 italic">No payments verified yet in this environment</span>
                      )}
                    </p>
                  </div>
                </div>
                <p className="text-xs text-white/40 mt-3">
                  This timestamp updates each time a customer's payment is confirmed via the Thawani polling check.
                  No webhook endpoint is required or configured.
                </p>
              </div>
            </div>

            {/* UAT → Live cutover checklist */}
            {!isLive && (
              <div className="rounded-2xl bg-amber-500/10 border border-amber-500/20 p-5">
                <div className="flex items-center gap-2 mb-3">
                  <AlertCircle className="w-5 h-5 text-amber-400" />
                  <h3 className="font-semibold text-amber-300">
                    {data.thawaniMode.toUpperCase()} Mode — Live Cutover Checklist
                  </h3>
                </div>
                <p className="text-sm text-white/60 mb-4">
                  Complete these steps in order to accept real OMR payments:
                </p>
                <ol className="space-y-2.5 text-sm text-white/70">
                  {[
                    <>Set <code className="bg-white/10 px-1.5 py-0.5 rounded text-amber-200">THAWANI_MODE=live</code> in Settings → Secrets</>,
                    <>Set <code className="bg-white/10 px-1.5 py-0.5 rounded text-amber-200">THAWANI_SECRET_KEY</code> to your live secret key from Thawani portal</>,
                    <>Set <code className="bg-white/10 px-1.5 py-0.5 rounded text-amber-200">THAWANI_PUBLISHABLE_KEY</code> to your live publishable key</>,
                    "Click Publish in the Manus Management UI to redeploy",
                    "Open this page and confirm the badge shows Live — Healthy",
                    "Buy one low-price ticket using your own card",
                    <>Confirm <code className="bg-white/10 px-1 rounded">/payment/success</code> shows Payment Confirmed</>,
                    "Confirm QR ticket email arrives in your inbox",
                    <>Confirm order shows <code className="bg-white/10 px-1 rounded">paid</code> in Admin → Orders</>,
                    "No Thawani webhook URL configuration is needed — leave the webhook URL empty in the Thawani dashboard",
                  ].map((step, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="shrink-0 w-5 h-5 rounded-full bg-amber-500/20 text-amber-300 text-xs flex items-center justify-center font-bold mt-0.5">
                        {i + 1}
                      </span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ol>
                <a
                  href="https://portal.thawani.om"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 mt-4 text-sm text-amber-300 hover:text-amber-200 transition-colors"
                >
                  <ExternalLink className="w-4 h-4" />
                  Open Thawani Merchant Portal
                </a>
              </div>
            )}

            {/* Live mode confirmation */}
            {isLive && data.thawaniConfigured && (
              <div className="rounded-2xl bg-emerald-500/10 border border-emerald-500/20 p-5">
                <div className="flex items-center gap-2 mb-2">
                  <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                  <h3 className="font-semibold text-emerald-300">Live Mode Active</h3>
                </div>
                <p className="text-sm text-white/60 leading-relaxed">
                  Thawani is configured in live mode. Real OMR payments are being accepted.
                  Run one small test transaction and verify the order status changes from{" "}
                  <code className="bg-white/10 px-1 rounded">pending</code> to{" "}
                  <code className="bg-white/10 px-1 rounded">paid</code> in Admin → Orders.
                  No webhook URL is needed in the Thawani dashboard.
                </p>
              </div>
            )}

            {/* Pending order reconciliation note */}
            <div className="rounded-2xl bg-white/[0.03] border border-white/10 p-5">
              <div className="flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-white/40 shrink-0 mt-0.5" />
                <div>
                  <h3 className="font-semibold text-white/80 mb-1">Pending Order Reconciliation</h3>
                  <p className="text-sm text-white/50 leading-relaxed">
                    If a customer paid but closed the browser before the success page loaded, their order may remain
                    in <code className="bg-white/10 px-1 rounded">pending</code> status.
                    Go to <a href="/admin/orders" className="text-[#00b4d8] hover:underline">Admin → Orders</a> to
                    filter orders pending for more than 30 minutes and use the{" "}
                    <strong className="text-white/70">Re-check with Thawani</strong> action to manually verify
                    each one. This queries Thawani's API directly using the stored session ID and confirms the
                    order only if <code className="bg-white/10 px-1 rounded">payment_status === "paid"</code>.
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
