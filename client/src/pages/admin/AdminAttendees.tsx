import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import {
  CheckCircle, Download, Mail, MailCheck, MessageCircle,
  QrCode, RotateCcw, ScanLine, Search, Smartphone, Users,
} from "lucide-react";
import { useState } from "react";
import { Link, useParams } from "wouter";
import Navigation from "../../components/Navigation";
import { useLanguage } from "../../contexts/LanguageContext";

// ─── Delivery badge ───────────────────────────────────────────────────────────

type AttendeeRow = {
  id: number;
  name: string | null;
  email: string | null;
  qrCode: string;
  checkedIn: boolean;
  checkedInAt: Date | null;
  tierName?: string | null;
  orderRef?: string | null;
  orderId?: number | null;
  emailSent?: boolean | null;
  smsSent?: boolean | null;
  smsChannel?: string | null;
  guestPhone?: string | null;
  createdAt: Date;
};

function DeliveryBadge({ row }: { row: AttendeeRow }) {
  if (row.emailSent) {
    return (
      <span className="inline-flex items-center gap-1 text-[#00E5FF] text-xs font-semibold">
        <MailCheck className="w-3 h-3" /> Email
      </span>
    );
  }
  if (row.smsSent) {
    const isWa = row.smsChannel === "whatsapp";
    return (
      <span className={`inline-flex items-center gap-1 text-xs font-semibold ${isWa ? "text-green-400" : "text-amber-400"}`}>
        {isWa ? <MessageCircle className="w-3 h-3" /> : <Smartphone className="w-3 h-3" />}
        {isWa ? "WhatsApp" : "SMS"}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-white/30 text-xs">
      <Mail className="w-3 h-3" /> None
    </span>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

export default function AdminAttendees() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const { t, isRTL } = useLanguage();
  const [search, setSearch] = useState("");
  const [qrInput, setQrInput] = useState("");
  const [resendingEmailId, setResendingEmailId] = useState<number | null>(null);
  const [resendingSmsId, setResendingSmsId] = useState<number | null>(null);
  const eventId = Number(id);
  const utils = trpc.useUtils();

  const { data: attendees, isLoading } = trpc.admin.attendees.useQuery(
    { eventId },
    { enabled: !!eventId && user?.role === "admin" }
  );

  const checkIn = trpc.admin.checkIn.useMutation({
    onSuccess: (result) => {
      if (result && (result as { status?: string }).status === "success") {
        toast.success("Checked in successfully!");
        utils.admin.attendees.invalidate();
      } else if (result && (result as { status?: string }).status === "already_checked_in") {
        toast.warning("Already checked in.");
      } else {
        toast.error("QR code not found.");
      }
      setQrInput("");
    },
    onError: (err) => toast.error(err.message),
  });

  const resendEmail = trpc.admin.resendTicketEmail.useMutation({
    onSuccess: (data) => {
      toast.success(data.simulated ? "Email simulated — check server logs." : "Ticket email resent!");
      utils.admin.attendees.invalidate();
      setResendingEmailId(null);
    },
    onError: (err) => { toast.error(err.message); setResendingEmailId(null); },
  });

  const resendSms = trpc.admin.resendTicketSms.useMutation({
    onSuccess: (data) => {
      const ch = data.channel === "whatsapp" ? "WhatsApp" : "SMS";
      toast.success(data.simulated ? `${ch} simulated — check server logs.` : `Ticket sent via ${ch}!`);
      utils.admin.attendees.invalidate();
      setResendingSmsId(null);
    },
    onError: (err) => { toast.error(err.message); setResendingSmsId(null); },
  });

  if (user?.role !== "admin") {
    return (
      <div className="min-h-screen bg-[#0B0B0F] flex items-center justify-center">
        <Navigation />
        <p className="text-white/50">Access denied</p>
      </div>
    );
  }

  const rows = (attendees ?? []) as AttendeeRow[];
  const filtered = rows.filter((a) => {
    const q = search.toLowerCase();
    return !q || (a.name?.toLowerCase().includes(q) || a.email?.toLowerCase().includes(q) || a.qrCode?.toLowerCase().includes(q));
  });

  const checkedInCount = rows.filter((a) => a.checkedIn).length;
  const emailSentCount = rows.filter((a) => a.emailSent).length;
  const smsSentCount = rows.filter((a) => a.smsSent).length;

  // Deduplicate by orderId so resend acts on the whole order
  const orderMap = new Map<number, AttendeeRow>();
  for (const a of rows) {
    if (a.orderId && !orderMap.has(a.orderId)) orderMap.set(a.orderId, a);
  }

  const exportCSV = () => {
    if (!rows.length) return;
    const headers = ["Name", "Email", "Phone", "Tier", "Order Ref", "QR Code", "Checked In", "Check-in Time", "Email Sent", "SMS Sent", "SMS Channel"];
    const csvRows = rows.map((a) => [
      a.name || "", a.email || "", a.guestPhone || "", a.tierName || "", a.orderRef || "",
      a.qrCode || "", a.checkedIn ? "Yes" : "No",
      a.checkedInAt ? new Date(a.checkedInAt).toLocaleString() : "",
      a.emailSent ? "Yes" : "No", a.smsSent ? "Yes" : "No", a.smsChannel || "",
    ]);
    const csv = [headers, ...csvRows].map((r) => r.map((c) => `"${c}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `attendees-event-${eventId}.csv`;
    a.click();
  };

  return (
    <div dir={isRTL ? "rtl" : "ltr"} className="min-h-screen bg-[#0B0B0F]">
      <Navigation />
      <div className="container pt-24 pb-16">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-black text-white flex items-center gap-3">
            <Users className="w-6 h-6 text-primary" />
            {t.admin_attendees} — Event #{eventId}
          </h1>
          <div className="flex gap-2">
            <Link href="/admin/checkin">
              <button className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#F5C542]/10 border border-[#F5C542]/30 text-[#F5C542] hover:bg-[#F5C542]/20 text-sm transition-all font-semibold">
                <ScanLine className="w-4 h-4" />
                QR Scanner
              </button>
            </Link>
            <button
              onClick={exportCSV}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-white/10 text-white/60 hover:text-white text-sm transition-all"
            >
              <Download className="w-4 h-4" />
              {t.admin_export_csv}
            </button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
          <div className="bg-[#14141C] rounded-2xl p-4 border border-white/5">
            <div className="text-2xl font-black text-white">{rows.length}</div>
            <div className="text-white/40 text-xs mt-1">Total Attendees</div>
          </div>
          <div className="bg-[#14141C] rounded-2xl p-4 border border-white/5">
            <div className="text-2xl font-black text-green-400">{checkedInCount}</div>
            <div className="text-white/40 text-xs mt-1">Checked In</div>
          </div>
          <div className="bg-[#14141C] rounded-2xl p-4 border border-white/5">
            <div className="text-2xl font-black text-[#00E5FF]">{emailSentCount}</div>
            <div className="text-white/40 text-xs mt-1">Emails Sent</div>
          </div>
          <div className="bg-[#14141C] rounded-2xl p-4 border border-white/5">
            <div className="text-2xl font-black text-green-400">{smsSentCount}</div>
            <div className="text-white/40 text-xs mt-1">WhatsApp / SMS</div>
          </div>
        </div>

        {/* QR Check-in */}
        <div className="bg-[#14141C] rounded-2xl p-5 border border-white/5 mb-6">
          <h2 className="font-bold text-white mb-3 flex items-center gap-2">
            <QrCode className="w-4 h-4 text-primary" />
            {t.admin_check_in}
          </h2>
          <div className="flex gap-2">
            <input
              type="text"
              value={qrInput}
              onChange={(e) => setQrInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && qrInput && checkIn.mutate({ qrCode: qrInput })}
              placeholder="Scan or type QR code..."
              className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white placeholder-white/20 outline-none focus:border-primary/50"
            />
            <button
              onClick={() => qrInput && checkIn.mutate({ qrCode: qrInput })}
              disabled={!qrInput || checkIn.isPending}
              className="px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-bold hover:opacity-90 disabled:opacity-50 transition-all"
            >
              {checkIn.isPending ? "..." : t.admin_check_in}
            </button>
          </div>
        </div>

        {/* Search */}
        <div className="relative mb-4">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, email, or QR code..."
            className="w-full bg-[#14141C] border border-white/10 rounded-xl pl-9 pr-4 py-2.5 text-sm text-white placeholder-white/20 outline-none focus:border-primary/50"
          />
        </div>

        {/* Table */}
        <div className="bg-[#14141C] rounded-2xl border border-white/5 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-white/5">
                  {["Name", "Email / Phone", "Tier", "Order Ref", "QR Code", "Check-in", "Delivery", "Actions"].map((h) => (
                    <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-white/40 uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {isLoading && (
                  <tr><td colSpan={8} className="px-5 py-8 text-center text-white/30 text-sm">Loading...</td></tr>
                )}
                {filtered.map((a) => {
                  const orderId = a.orderId;
                  const isResendingEmail = resendingEmailId === orderId;
                  const isResendingSms = resendingSmsId === orderId;
                  const hasPhone = !!a.guestPhone;
                  return (
                    <tr key={a.id} className="border-b border-white/5 hover:bg-white/[0.02] transition-colors">
                      <td className="px-4 py-3 text-white text-sm font-medium">{a.name || "—"}</td>
                      <td className="px-4 py-3 text-xs">
                        <div className="text-white/60">{a.email || "—"}</div>
                        {a.guestPhone && (
                          <div className="text-green-400/70 mt-0.5 flex items-center gap-1">
                            <Smartphone className="w-2.5 h-2.5" />
                            {a.guestPhone}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 text-white/60 text-sm">{a.tierName || "—"}</td>
                      <td className="px-4 py-3 font-mono text-primary text-xs">{a.orderRef || "—"}</td>
                      <td className="px-4 py-3 font-mono text-white/40 text-xs">{a.qrCode?.slice(0, 14)}…</td>
                      <td className="px-4 py-3">
                        {a.checkedIn ? (
                          <span className="flex items-center gap-1 text-green-400 text-xs font-semibold">
                            <CheckCircle className="w-3 h-3" /> In
                          </span>
                        ) : (
                          <span className="text-white/30 text-xs">Pending</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <DeliveryBadge row={a} />
                      </td>
                      <td className="px-4 py-3">
                        {orderId && (
                          <div className="flex items-center gap-1.5">
                            {/* Email resend */}
                            <button
                              onClick={() => { setResendingEmailId(orderId); resendEmail.mutate({ orderId }); }}
                              disabled={isResendingEmail}
                              title={a.emailSent ? "Resend ticket email" : "Send ticket email"}
                              className="flex items-center gap-1 px-2 py-1.5 rounded-lg border border-white/10 text-white/50 hover:text-[#00E5FF] hover:border-[#00E5FF]/40 text-xs transition-all disabled:opacity-40"
                            >
                              {isResendingEmail ? <RotateCcw className="w-3 h-3 animate-spin" /> : <Mail className="w-3 h-3" />}
                              <span className="hidden sm:inline">{a.emailSent ? "Re-email" : "Email"}</span>
                            </button>
                            {/* WhatsApp / SMS resend */}
                            <button
                              onClick={() => {
                                if (!hasPhone) { toast.error("No phone number on this order."); return; }
                                setResendingSmsId(orderId);
                                resendSms.mutate({ orderId });
                              }}
                              disabled={isResendingSms}
                              title={hasPhone ? (a.smsSent ? "Resend via WhatsApp/SMS" : "Send via WhatsApp/SMS") : "No phone number on this order"}
                              className={`flex items-center gap-1 px-2 py-1.5 rounded-lg border text-xs transition-all disabled:opacity-40 ${
                                hasPhone
                                  ? "border-white/10 text-white/50 hover:text-green-400 hover:border-green-400/40"
                                  : "border-white/5 text-white/20 cursor-not-allowed"
                              }`}
                            >
                              {isResendingSms ? <RotateCcw className="w-3 h-3 animate-spin" /> : <MessageCircle className="w-3 h-3" />}
                              <span className="hidden sm:inline">{a.smsSent ? "Re-WA" : "WA/SMS"}</span>
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
                {filtered.length === 0 && !isLoading && (
                  <tr><td colSpan={8} className="px-5 py-8 text-center text-white/30 text-sm">No attendees found</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Info box */}
        <div className="mt-6 bg-[#14141C] rounded-2xl p-5 border border-white/5">
          <h3 className="text-white font-bold mb-2 flex items-center gap-2">
            <MessageCircle className="w-4 h-4 text-green-400" />
            Ticket Delivery Channels
          </h3>
          <p className="text-white/50 text-sm leading-relaxed">
            Tickets are delivered via <strong className="text-white/70">Email</strong> first. If email fails or is
            unconfigured, the system automatically falls back to <strong className="text-white/70">WhatsApp</strong>{" "}
            (preferred) or <strong className="text-white/70">SMS</strong> when a phone number was provided at checkout.
            The <em>Delivery</em> column shows which channel was used. Use the action buttons to manually resend via
            either channel at any time. WhatsApp/SMS requires{" "}
            <code className="text-green-400 bg-white/5 px-1 rounded">TWILIO_ACCOUNT_SID</code>,{" "}
            <code className="text-green-400 bg-white/5 px-1 rounded">TWILIO_AUTH_TOKEN</code>, and{" "}
            <code className="text-green-400 bg-white/5 px-1 rounded">TWILIO_FROM_NUMBER</code> secrets.
          </p>
        </div>
      </div>
    </div>
  );
}
