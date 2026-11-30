import { trpc } from "@/lib/trpc";
import {
  Calendar,
  CheckCircle,
  Download,
  Instagram,
  MapPin,
  MessageCircle,
  QrCode,
  Share2,
  Ticket,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "wouter";
import EventCard from "../components/EventCard";
import Footer from "../components/Footer";
import Navigation from "../components/Navigation";
import RecommendationRow from "../components/RecommendationRow";
import WhatsAppButton from "../components/WhatsAppButton";
import { useLanguage } from "../contexts/LanguageContext";

export default function Confirmation() {
  const { reference } = useParams<{ reference: string }>();
  const { t, language, isRTL } = useLanguage();
  const [showConfetti, setShowConfetti] = useState(false);
  const confettiRef = useRef<HTMLDivElement>(null);

  const { data, isLoading, error } = trpc.checkout.getByReference.useQuery({ reference: reference! });
  const { data: walletConfig } = trpc.checkout.getWalletConfig.useQuery();
  const { data: googleWalletData } = trpc.checkout.getGoogleWalletUrl.useQuery(
    { orderReference: reference! },
    { enabled: !!reference }
  );
  const { data: alsoLikeEvents = [] } = trpc.recommendations.trending.useQuery({ limit: 4 });

  // Trigger confetti animation on mount
  useEffect(() => {
    const timer = setTimeout(() => setShowConfetti(true), 300);
    return () => clearTimeout(timer);
  }, []);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#0B0B0F]">
        <Navigation />
        <div className="container pt-24 pb-16 text-center">
          <div className="w-16 h-16 border-2 border-primary/30 border-t-primary rounded-full animate-spin mx-auto mb-4" />
          <p className="text-white/50">{t.common_loading}</p>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen bg-[#0B0B0F]">
        <Navigation />
        <div className="container pt-24 pb-16 text-center">
          <p className="text-white/50 mb-4">{t.common_error}</p>
          <Link href="/" className="text-primary hover:underline">{t.common_back}</Link>
        </div>
      </div>
    );
  }

  const { order, items, attendees, event } = data;
  const eventTitle = language === "ar" && (event as any)?.titleAr ? (event as any).titleAr : event?.title;
  const eventDate = event ? new Date(event.date) : null;
  const shareText = `I just got tickets to ${event?.title}! 🎉 Get yours at omanevents.live`;
  const whatsappShareUrl = `https://wa.me/?text=${encodeURIComponent(shareText)}`;

  const handleAppleWallet = () => {
    window.location.href = `/api/wallet/apple/${reference}`;
  };

  const handleGoogleWallet = () => {
    if (googleWalletData?.url) window.open(googleWalletData.url, "_blank");
  };

  const addToGoogleCalendar = () => {
    if (!event || !eventDate) return;
    const start = eventDate.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
    const end = new Date(eventDate.getTime() + 3 * 60 * 60 * 1000).toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
    const url = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(event.title)}&dates=${start}/${end}&details=${encodeURIComponent(`Order: ${order.reference}`)}&location=${encodeURIComponent(event.venueName || "")}`;
    window.open(url, "_blank");
  };

  const addToAppleCalendar = () => {
    if (!event || !eventDate) return;
    const start = eventDate.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
    const end = new Date(eventDate.getTime() + 3 * 60 * 60 * 1000).toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
    const ics = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "BEGIN:VEVENT",
      `DTSTART:${start}`,
      `DTEND:${end}`,
      `SUMMARY:${event.title}`,
      `DESCRIPTION:Order Reference: ${order.reference}`,
      `LOCATION:${event.venueName || ""}`,
      "END:VEVENT",
      "END:VCALENDAR",
    ].join("\r\n");
    const blob = new Blob([ics], { type: "text/calendar" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${event.title.replace(/[^a-z0-9]/gi, "-").toLowerCase()}.ics`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const downloadTicketPdf = (qrCode: string, ticketNum: number) => {
    // Build a simple printable ticket page and trigger print-to-PDF
    const win = window.open("", "_blank");
    if (!win) return;
    win.document.write(`
      <html><head><title>Ticket ${ticketNum} - ${event?.title}</title>
      <style>
        body { font-family: Arial, sans-serif; padding: 40px; background: #fff; color: #111; }
        .ticket { border: 2px solid #1B4D4A; border-radius: 16px; padding: 32px; max-width: 480px; margin: 0 auto; }
        .title { font-size: 22px; font-weight: 900; color: #1B4D4A; margin-bottom: 4px; }
        .meta { color: #555; font-size: 14px; margin-bottom: 24px; }
        .qr-label { font-family: monospace; font-size: 13px; color: #333; text-align: center; margin-top: 12px; }
        .ref { font-size: 12px; color: #888; margin-top: 16px; }
        @media print { body { padding: 0; } }
      </style></head>
      <body>
        <div class="ticket">
          <div class="title">${event?.title}</div>
          <div class="meta">${eventDate?.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" })} · ${event?.venueName || ""}</div>
          <div class="meta">Ticket ${ticketNum} · ${items[0]?.tierName ?? "General Admission"}</div>
          <div style="text-align:center;padding:16px 0;">
            <svg width="180" height="180" viewBox="0 0 180 180" xmlns="http://www.w3.org/2000/svg">
              <rect width="180" height="180" fill="#fff"/>
              <text x="90" y="100" text-anchor="middle" font-size="10" font-family="monospace" fill="#111">${qrCode}</text>
              <rect x="10" y="10" width="40" height="40" fill="none" stroke="#111" stroke-width="4"/>
              <rect x="130" y="10" width="40" height="40" fill="none" stroke="#111" stroke-width="4"/>
              <rect x="10" y="130" width="40" height="40" fill="none" stroke="#111" stroke-width="4"/>
            </svg>
          </div>
          <div class="qr-label">${qrCode}</div>
          <div class="ref">Order: ${order.reference} · omanevents.live</div>
        </div>
        <script>window.onload = () => { window.print(); }<\/script>
      </body></html>
    `);
    win.document.close();
  };

  return (
    <div dir={isRTL ? "rtl" : "ltr"} className="min-h-screen bg-[#0B0B0F]">
      <Navigation />

      {/* Confetti burst animation */}
      {showConfetti && (
        <div className="fixed inset-0 pointer-events-none z-50 overflow-hidden" ref={confettiRef}>
          {Array.from({ length: 60 }).map((_, i) => (
            <div
              key={i}
              className="absolute w-2 h-2 rounded-sm opacity-0"
              style={{
                left: `${Math.random() * 100}%`,
                top: `-${Math.random() * 20}px`,
                backgroundColor: ["#C5A028", "#1B4D4A", "#fff", "#F5C542", "#4ade80", "#f87171"][i % 6],
                animation: `confetti-fall ${1.5 + Math.random() * 2}s ease-in forwards`,
                animationDelay: `${Math.random() * 0.8}s`,
                transform: `rotate(${Math.random() * 360}deg)`,
              }}
            />
          ))}
        </div>
      )}

      <div className="container pt-20 pb-16">
        {/* Success header */}
        <div className="text-center py-12">
          <div className="w-20 h-20 rounded-full bg-green-500/10 border border-green-500/30 flex items-center justify-center mx-auto mb-6 animate-bounce" style={{ animationDuration: "1s", animationIterationCount: "3" }}>
            <CheckCircle className="w-10 h-10 text-green-400" />
          </div>
          <h1 className="text-3xl sm:text-4xl font-black text-white mb-2">{t.confirm_title}</h1>
          <p className="text-white/50 mb-2">{t.confirm_subtitle}</p>
          {order.guestEmail && (
            <p className="text-white/70 text-sm">
              {t.confirm_email_sent} <span className="text-primary">{order.guestEmail}</span>
            </p>
          )}
          <div className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/5 border border-white/10">
            <span className="text-white/70 text-sm">{t.confirm_order_ref}:</span>
            <span className="font-mono font-bold text-primary">{order.reference}</span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 max-w-4xl mx-auto">
          {/* Tickets */}
          <div className="space-y-4">
            <h2 className="font-bold text-white text-lg flex items-center gap-2">
              <Ticket className="w-5 h-5 text-primary" />
              Your Tickets ({attendees.length})
            </h2>
            {attendees.map((attendee, i) => (
              <div
                key={attendee.id}
                className="bg-[#14141C] border border-white/10 rounded-2xl overflow-hidden"
              >
                {/* Ticket header */}
                <div className="bg-gradient-to-r from-primary/10 to-transparent p-4 border-b border-white/5">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="font-bold text-white text-sm">{eventTitle}</div>
                  <div className="text-white/70 text-xs mt-0.5">
                      {items[0]?.tierName ?? "General"} · Ticket {i + 1} of {attendees.length}
                    </div>
                    </div>
                    <div className="text-xs font-bold text-primary">#{i + 1}</div>
                  </div>
                </div>

                {/* QR Code */}
                <div className="p-6 flex flex-col items-center">
                  <div className="w-40 h-40 bg-white rounded-xl flex items-center justify-center mb-3 p-2">
                    {/* QR Code visual representation */}
                    <div className="w-full h-full relative">
                      <QrCode className="w-full h-full text-black" />
                      <div className="absolute inset-0 flex items-center justify-center">
                        <div className="bg-white px-1 py-0.5 rounded text-black text-[6px] font-mono font-bold">
                          {attendee.qrCode?.slice(0, 12)}
                        </div>
                      </div>
                    </div>
                  </div>
                  <p className="text-white/70 text-xs text-center">{t.confirm_qr_instruction}</p>
                  <p className="font-mono text-white/60 text-xs mt-1">{attendee.qrCode}</p>
                </div>

                {/* Event details */}
                <div className="px-4 pb-4 space-y-2">
                  {eventDate && (
                    <div className="flex items-center gap-2 text-sm text-white/60">
                      <Calendar className="w-4 h-4 text-primary" />
                      {eventDate.toLocaleDateString(language === "ar" ? "ar-OM" : "en-GB", {
                        weekday: "long", day: "numeric", month: "long",
                      })}
                    </div>
                  )}
                  {event?.venueName && (
                    <div className="flex items-center gap-2 text-sm text-white/60">
                      <MapPin className="w-4 h-4 text-primary" />
                      {event.venueName}
                    </div>
                  )}
                </div>

                {/* Download */}
                <div className="px-4 pb-4">
                  <button
                    onClick={() => downloadTicketPdf(attendee.qrCode ?? order.reference, i + 1)}
                    className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl border border-white/10 text-white/60 hover:text-white hover:border-white/20 text-sm transition-all"
                  >
                    <Download className="w-4 h-4" />
                    {t.confirm_download_ticket}
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Actions */}
          <div className="space-y-4">
            {/* Add to Calendar */}
            <div className="bg-[#14141C] border border-white/10 rounded-2xl p-5">
              <h3 className="font-bold text-white mb-4 flex items-center gap-2">
                <Calendar className="w-5 h-5 text-primary" />
                {t.confirm_add_calendar}
              </h3>
              <div className="space-y-2">
                <button
                  onClick={addToGoogleCalendar}
                  className="w-full flex items-center gap-3 p-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-white text-sm transition-all"
                >
                  <span className="text-xl">📅</span>
                  {t.confirm_add_google}
                </button>
                <button
                  onClick={addToAppleCalendar}
                  className="w-full flex items-center gap-3 p-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-white text-sm transition-all"
                >
                  <span className="text-xl">🍎</span>
                  {t.confirm_add_apple} / Outlook (.ics)
                </button>
              </div>
            </div>

            {/* Wallet Passes */}
            <div className="bg-[#14141C] border border-white/10 rounded-2xl p-5">
              <h3 className="font-bold text-white mb-1 flex items-center gap-2">
                <Ticket className="w-5 h-5 text-[#F5C542]" />
                Save to Wallet
              </h3>
              <p className="text-white/70 text-xs mb-4">Add your ticket to your phone's wallet for easy door scanning — no internet needed at the venue</p>
              <div className="space-y-2">
                <button
                  onClick={handleAppleWallet}
                  className="w-full flex items-center gap-3 p-3 rounded-xl bg-black border border-white/20 hover:border-white/50 text-white text-sm transition-all group"
                >
                  <div className="w-9 h-9 rounded-lg bg-white/10 flex items-center justify-center flex-shrink-0">
                    <Download className="w-4 h-4 text-white group-hover:scale-110 transition-transform" />
                  </div>
                  <div className="text-left flex-1">
                    <div className="font-semibold text-sm">Add to Apple Wallet</div>
                    <div className="text-white/70 text-xs">.pkpass · iPhone &amp; Apple Watch</div>
                  </div>
                  {walletConfig?.appleConfigured
                    ? <span className="text-xs text-green-400 bg-green-400/10 px-2 py-0.5 rounded-full">Signed</span>
                    : <span className="text-xs text-yellow-400 bg-yellow-400/10 px-2 py-0.5 rounded-full">Preview</span>
                  }
                </button>
                <button
                  onClick={handleGoogleWallet}
                  className="w-full flex items-center gap-3 p-3 rounded-xl bg-[#1a73e8]/10 border border-[#1a73e8]/30 hover:border-[#1a73e8]/60 text-white text-sm transition-all group"
                >
                  <div className="w-9 h-9 rounded-lg bg-[#1a73e8]/20 flex items-center justify-center flex-shrink-0">
                    <span className="text-[#1a73e8] font-bold text-base leading-none">G</span>
                  </div>
                  <div className="text-left flex-1">
                    <div className="font-semibold text-sm">Add to Google Wallet</div>
                    <div className="text-white/70 text-xs">Android &amp; Google Pay</div>
                  </div>
                  {walletConfig?.googleConfigured
                    ? <span className="text-xs text-green-400 bg-green-400/10 px-2 py-0.5 rounded-full">Live</span>
                    : <span className="text-xs text-yellow-400 bg-yellow-400/10 px-2 py-0.5 rounded-full">Preview</span>
                  }
                </button>
              </div>
            </div>

            {/* Share */}
            <div className="bg-[#14141C] border border-white/10 rounded-2xl p-5">
              <h3 className="font-bold text-white mb-4 flex items-center gap-2">
                <Share2 className="w-5 h-5 text-primary" />
                {t.event_share}
              </h3>
              <div className="space-y-2">
                <a
                  href={whatsappShareUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="whatsapp-btn w-full justify-center py-3 text-sm"
                >
                  <MessageCircle className="w-4 h-4 fill-white" />
                  {t.confirm_share_whatsapp}
                </a>
                <button className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-gradient-to-r from-purple-500/20 to-pink-500/20 border border-purple-500/20 text-white text-sm hover:opacity-80 transition-all">
                  <Instagram className="w-4 h-4" />
                  {t.confirm_share_instagram}
                </button>
              </div>
            </div>

            {/* Directions */}
            {event?.venueLat && event?.venueLng && (
              <a
                href={`https://maps.google.com/?q=${event.venueLat},${event.venueLng}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-2 w-full py-3 rounded-xl border border-white/10 text-white/60 hover:text-white hover:border-white/20 text-sm transition-all"
              >
                <MapPin className="w-4 h-4" />
                {t.confirm_directions}
              </a>
            )}

            {/* Order summary */}
            <div className="bg-[#14141C] border border-white/10 rounded-2xl p-5">
              <h3 className="font-bold text-white mb-3 text-sm">Order Summary</h3>
              {items.map((item) => (
                <div key={item.id} className="flex justify-between text-sm py-1">
                  <span className="text-white/60">{item.tierName} × {item.quantity}</span>
                  <span className="text-white">{Number(item.subtotal).toFixed(3)} OMR</span>
                </div>
              ))}
              <div className="border-t border-white/5 mt-2 pt-2 flex justify-between font-bold">
                <span className="text-white">{t.checkout_total}</span>
                <span className="text-primary">{Number(order.total).toFixed(3)} OMR</span>
              </div>
            </div>
          </div>
        </div>

        {/* You may also like */}
        {alsoLikeEvents.length > 0 && (
          <div className="mt-8">
            <RecommendationRow
              title={t.confirm_you_may_like}
              icon={Ticket}
              iconColor="text-primary"
              tagVariant="default"
              events={alsoLikeEvents}
              isLoading={false}
              viewAllHref="/events"
              viewAllLabel={t.home_view_all}
              cols="4"
            />
          </div>
        )}
      </div>
      <Footer />
      <WhatsAppButton variant="floating" />
    </div>
  );
}
