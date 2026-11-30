import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle,
  Clock,
  CreditCard,
  Lock,
  MessageCircle,
  Minus,
  Plus,
  Shield,
  Tag,
  Ticket,
  User,
  WifiOff,
  Zap,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useLocation, useParams, useSearch } from "wouter";
import Navigation from "../components/Navigation";
import WhatsAppButton from "../components/WhatsAppButton";
import { useAuth } from "../_core/hooks/useAuth";
import { getLoginUrl } from "@/const";
import { useLanguage } from "../contexts/LanguageContext";
import { useOfflineStatus } from "../hooks/useOfflineStatus";
import { enqueueOrder } from "../lib/checkoutQueue";
import { registerCheckoutSync } from "../lib/syncRegistration";

const WHATSAPP_NUMBER = "97655228";

export default function Checkout() {
  const { eventSlug } = useParams<{ eventSlug: string }>();
  const { t, isRTL } = useLanguage();
  const [, navigate] = useLocation();
  const searchStr = useSearch();
  const params = new URLSearchParams(searchStr);

  // Parse pre-selected tiers from URL
  const preselected = params.get("tiers");
  const initialTiers: Record<number, number> = preselected ? JSON.parse(preselected) : {};

  const [step, setStep] = useState(1);
  const [tierQty, setTierQty] = useState<Record<number, number>>(initialTiers);
  const [promoCode, setPromoCode] = useState("");
  const [promoApplied, setPromoApplied] = useState<{ code: string; discount: number; type: string } | null>(null);
  const [promoError, setPromoError] = useState("");
  const [form, setForm] = useState({ name: "", email: "", phone: "" });
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [paymentMethod, setPaymentMethod] = useState<"card" | "apple_pay" | "google_pay">("card");
  const { user, isAuthenticated } = useAuth();

  // Pre-fill form from logged-in user
  useEffect(() => {
    if (user) {
      setForm((prev) => ({
        name: prev.name || user.name || "",
        email: prev.email || user.email || "",
        phone: prev.phone,
      }));
    }
  }, [user]);

  const { data: eventData, isLoading } = trpc.events.bySlug.useQuery({ slug: eventSlug! });
  const validatePromo = trpc.checkout.validatePromo.useMutation();
  const createOrder = trpc.checkout.createOrder.useMutation();
  const createThawaniSessionMut = trpc.checkout.createThawaniSession.useMutation();
  const thawaniConfig = trpc.checkout.getThawaniConfig.useQuery();
  const createPayPalOrderMut = trpc.checkout.createPayPalOrder.useMutation();
  const [isRedirecting, setIsRedirecting] = useState(false);
  const [isQueued, setIsQueued] = useState(false);
  const [selectedGateway, setSelectedGateway] = useState<"thawani" | "paypal">("thawani");
  const isOffline = useOfflineStatus();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#0B0B0F]">
        <Navigation />
        <div className="container pt-24 pb-16">
          <div className="skeleton h-96 rounded-2xl" />
        </div>
      </div>
    );
  }

  if (!eventData) {
    return (
      <div className="min-h-screen bg-[#0B0B0F] flex items-center justify-center">
        <Navigation />
        <div className="text-center">
          <p className="text-white/50 mb-4">{t.common_error}</p>
          <Link href="/events" className="text-primary hover:underline">{t.common_back}</Link>
        </div>
      </div>
    );
  }

  const { event, tiers } = eventData;

  const setQty = (tierId: number, delta: number, max: number) => {
    setTierQty((prev) => {
      const current = prev[tierId] || 0;
      const next = Math.max(0, Math.min(max, current + delta));
      return { ...prev, [tierId]: next };
    });
  };

  const totalTickets = Object.values(tierQty).reduce((s, q) => s + q, 0);
  const subtotal = Object.entries(tierQty).reduce((sum, [tierId, qty]) => {
    const tier = tiers.find((t) => t.id === Number(tierId));
    return sum + (Number(tier?.price ?? 0) * qty);
  }, 0);
  const SERVICE_FEE_RATE = 0.03;
  const discount = promoApplied
    ? promoApplied.type === "percentage"
      ? subtotal * (promoApplied.discount / 100)
      : promoApplied.discount
    : 0;
  const discountedSubtotal = Math.max(0, subtotal - discount);
  const serviceFee = discountedSubtotal > 0 ? discountedSubtotal * SERVICE_FEE_RATE : 0;
  const total = discountedSubtotal + serviceFee;

  const handleApplyPromo = async () => {
    if (!promoCode.trim()) return;
    setPromoError("");
    try {
      const result = await validatePromo.mutateAsync({ code: promoCode, eventId: event.id });
      setPromoApplied({ code: promoCode, discount: result.discountValue, type: result.discountType });
      toast.success(t.checkout_promo_applied);
    } catch {
      setPromoError("Invalid or expired promo code");
      setPromoApplied(null);
    }
  };

  const validateForm = () => {
    const errors: Record<string, string> = {};
    if (!form.name.trim()) errors.name = "Name is required";
    if (!form.email.trim() || !/\S+@\S+\.\S+/.test(form.email)) errors.email = "Valid email required";
    if (!form.phone.trim()) errors.phone = "Phone is required";
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleContinue = () => {
    if (totalTickets === 0) {
      toast.error("Please select at least one ticket");
      return;
    }
    if (!validateForm()) return;
    if (!isAuthenticated) {
      sessionStorage.setItem("checkout_return", window.location.pathname + window.location.search);
      window.location.href = getLoginUrl();
      return;
    }
    setStep(2);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handlePay = async () => {
    setIsRedirecting(true);
    try {
      const items = Object.entries(tierQty)
        .filter(([, qty]) => qty > 0)
        .map(([tierId, qty]) => ({ tierId: Number(tierId), quantity: qty }));

      // If offline, queue the order for background sync
      if (isOffline || !navigator.onLine) {
        await enqueueOrder({
          eventId:    event.id,
          eventTitle: event.title,
          eventSlug:  event.slug,
          items,
          guestName:   form.name,
          guestEmail:  form.email,
          guestPhone:  form.phone,
          promoCode:   promoApplied?.code,
          utmSource:   new URLSearchParams(window.location.search).get("utm_source") || undefined,
          utmMedium:   new URLSearchParams(window.location.search).get("utm_medium") || undefined,
          utmCampaign: new URLSearchParams(window.location.search).get("utm_campaign") || undefined,
        });
        await registerCheckoutSync();
        setIsQueued(true);
        setIsRedirecting(false);
        toast.success("You're offline — your order has been saved and will complete automatically when you reconnect.");
        return;
      }

      // Step 1: Create order record
      const orderResult = await createOrder.mutateAsync({
        eventId: event.id,
        items,
        guestName: form.name,
        guestEmail: form.email,
        guestPhone: form.phone,
        promoCode: promoApplied?.code,
        utmSource: new URLSearchParams(window.location.search).get("utm_source") || undefined,
        utmMedium: new URLSearchParams(window.location.search).get("utm_medium") || undefined,
        utmCampaign: new URLSearchParams(window.location.search).get("utm_campaign") || undefined,
      });

            // Step 2: Route to selected payment gateway
      if (selectedGateway === "paypal") {
        const paypalResult = await createPayPalOrderMut.mutateAsync({
          orderId: orderResult.orderId,
          origin: window.location.origin,
        });
        // Redirect to PayPal approval page
        window.location.href = paypalResult.approveUrl;
      } else {
        // Thawani (default)
        const session = await createThawaniSessionMut.mutateAsync({
          orderId: orderResult.orderId,
          origin: window.location.origin,
        });
        window.location.href = session.redirectUrl;
      }
    } catch (err: any) {
      setIsRedirecting(false);
      toast.error(err.message || t.common_error);
    }
  };

  const whatsappMsg = `Hi! I'd like to reserve ${totalTickets} ticket(s) for "${event.title}". Total: ${total.toFixed(3)} OMR. Name: ${form.name || "[Your Name]"}, Email: ${form.email || "[Your Email]"}`;

  return (
    <div dir={isRTL ? "rtl" : "ltr"} className="min-h-screen bg-[#0B0B0F]">
      <Navigation />
      <div className="container pt-20 pb-16 lg:pb-16 pb-28">
        {/* Header */}
        <div className="py-6 flex items-center gap-4">
          <button
            onClick={() => step === 1 ? window.history.back() : setStep(1)}
            className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-white/60 hover:text-white transition-all"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h1 className="text-xl font-bold text-white">{t.checkout_title}</h1>
            <p className="text-white/70 text-sm">{event.title}</p>
          </div>
        </div>

        {/* Steps indicator */}
        <div className="flex items-center gap-3 mb-8">
          {[1, 2].map((s) => (
            <div key={s} className="flex items-center gap-2">
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold transition-all ${
                  s < step
                    ? "bg-green-500 text-white"
                    : s === step
                    ? "bg-primary text-primary-foreground"
                    : "bg-white/10 text-white/70"
                }`}
              >
                {s < step ? <CheckCircle className="w-4 h-4" /> : s}
              </div>
              <span className={`text-sm font-medium ${s === step ? "text-white" : "text-white/70"}`}>
                {s === 1 ? t.checkout_step1 : t.checkout_step2}
              </span>
              {s < 2 && <div className="w-8 h-px bg-white/10 mx-1" />}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main form */}
          <div className="lg:col-span-2 space-y-6">
            {step === 1 && (
              <>
                {/* Ticket selection */}
                <div className="bg-[#14141C] rounded-2xl p-6 border border-white/8">
                  <h2 className="font-bold text-white mb-4 flex items-center gap-2">
                    <Ticket className="w-5 h-5 text-primary" />
                    Select Tickets
                  </h2>
                  <div className="space-y-3">
                    {tiers.map((tier) => {
                      const available = (tier.totalInventory || 0) - (tier.soldCount || 0);
                      const qty = tierQty[tier.id] || 0;
                      const isVip = tier.name.toLowerCase().includes("vip");
                      return (
                        <div key={tier.id} className={`tier-card p-4 ${isVip ? "tier-vip" : ""}`}>
                          <div className="flex items-center justify-between">
                            <div>
                              <div className="font-semibold text-white text-sm">{tier.name}</div>
                              {tier.description && <p className="text-white/70 text-xs mt-0.5">{tier.description}</p>}
                              <div className="text-primary font-bold text-sm mt-1">
                                {Number(tier.price) === 0 ? t.common_free : `${Number(tier.price).toFixed(3)} ${t.common_omr}`}
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <button
                                onClick={() => setQty(tier.id, -1, tier.maxPerOrder || 10)}
                                disabled={qty === 0}
                                aria-label={`Decrease quantity for ${tier.name}`}
                                className="w-8 h-8 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center text-white disabled:opacity-30 transition-all"
                              >
                                <Minus className="w-3.5 h-3.5" />
                              </button>
                              <span className="w-8 text-center font-bold text-white">{qty}</span>
                              <button
                                onClick={() => setQty(tier.id, 1, tier.maxPerOrder || 10)}
                                disabled={qty >= (tier.maxPerOrder || 10) || qty >= available}
                                aria-label={`Increase quantity for ${tier.name}`}
                                className="w-8 h-8 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center text-white disabled:opacity-30 transition-all"
                              >
                                <Plus className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Contact details */}
                <div className="bg-[#14141C] rounded-2xl p-6 border border-white/8">
                  <h2 className="font-bold text-white mb-4">{t.checkout_step1}</h2>
                  <p className="text-white/70 text-xs mb-4">{t.checkout_guest_note}</p>
                  <div className="space-y-4">
                    {[
                      { key: "name", label: t.checkout_name, type: "text", placeholder: "Ahmed Al-Rashidi" },
                      { key: "email", label: t.checkout_email, type: "email", placeholder: "ahmed@example.com" },
                      { key: "phone", label: t.checkout_phone, type: "tel", placeholder: "+968 9XXX XXXX" },
                    ].map(({ key, label, type, placeholder }) => (
                      <div key={key}>
                        <label className="text-sm font-medium text-white/70 block mb-1.5">{label}</label>
                        <input
                          type={type}
                          value={form[key as keyof typeof form]}
                          onChange={(e) => setForm({ ...form, [key]: e.target.value })}
                          placeholder={placeholder}
                          className={`w-full bg-white/5 border rounded-xl px-4 py-3 text-sm text-white placeholder-white/20 outline-none focus:border-primary/50 transition-all ${
                            formErrors[key] ? "border-red-500/50" : "border-white/10"
                          }`}
                        />
                        {formErrors[key] && <p className="text-red-400 text-xs mt-1">{formErrors[key]}</p>}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Promo code */}
                <div className="bg-[#14141C] rounded-2xl p-6 border border-white/8">
                  <h2 className="font-bold text-white mb-4 flex items-center gap-2">
                    <Tag className="w-5 h-5 text-accent" />
                    {t.checkout_promo}
                  </h2>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={promoCode}
                      onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                      placeholder="OMAN2025"
                      disabled={!!promoApplied}
                      className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white placeholder-white/20 outline-none focus:border-primary/50 transition-all disabled:opacity-50"
                    />
                    <button
                      onClick={handleApplyPromo}
                      disabled={!!promoApplied || validatePromo.isPending}
                      className="px-4 py-2.5 rounded-xl bg-accent/10 border border-accent/30 text-accent text-sm font-semibold hover:bg-accent/20 transition-all disabled:opacity-50"
                    >
                      {t.checkout_promo_apply}
                    </button>
                  </div>
                  {promoError && <p className="text-red-400 text-xs mt-2">{promoError}</p>}
                  {promoApplied && (
                    <p className="text-green-400 text-xs mt-2 flex items-center gap-1">
                      <CheckCircle className="w-3 h-3" />
                      {t.checkout_promo_applied} — {promoApplied.type === "percentage" ? `${promoApplied.discount}% off` : `${promoApplied.discount.toFixed(3)} OMR off`}
                    </p>
                  )}
                </div>

                <button
                  onClick={handleContinue}
                  className="w-full flex items-center justify-center gap-2 py-4 rounded-xl bg-primary text-primary-foreground font-bold hover:opacity-90 transition-opacity glow-accent"
                >
                  {t.checkout_continue}
                  <ArrowRight className="w-4 h-4" />
                </button>
              </>
            )}

            {step === 2 && (
              <>
                {/* Payment method */}
                <div className="bg-[#14141C] rounded-2xl p-6 border border-white/8">
                  <h2 className="font-bold text-white mb-4 flex items-center gap-2">
                    <CreditCard className="w-5 h-5 text-primary" />
                    {t.checkout_payment_method}
                  </h2>
                  <div className="space-y-2">
                    {[
                      { id: "card", label: t.checkout_card, icon: "💳" },
                      { id: "apple_pay", label: t.checkout_apple_pay, icon: "" },
                      { id: "google_pay", label: t.checkout_google_pay, icon: "G" },
                    ].map(({ id, label, icon }) => (
                      <button
                        key={id}
                        onClick={() => setPaymentMethod(id as any)}
                        className={`w-full flex items-center gap-3 p-4 rounded-xl border transition-all ${
                          paymentMethod === id
                            ? "border-primary bg-primary/5"
                            : "border-white/10 bg-white/5 hover:border-white/20"
                        }`}
                      >
                        <span className="text-xl">{icon}</span>
                        <span className="font-medium text-white text-sm">{label}</span>
                        {paymentMethod === id && (
                          <CheckCircle className="w-4 h-4 text-primary ml-auto" />
                        )}
                      </button>
                    ))}
                  </div>

                  {paymentMethod === "card" && (
                    <div className="mt-4 space-y-3">
                      <input
                        type="text"
                        placeholder="Card Number"
                        maxLength={19}
                        className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder-white/20 outline-none focus:border-primary/50"
                      />
                      <div className="grid grid-cols-2 gap-3">
                        <input
                          type="text"
                          placeholder="MM / YY"
                          maxLength={5}
                          className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder-white/20 outline-none focus:border-primary/50"
                        />
                        <input
                          type="text"
                          placeholder="CVV"
                          maxLength={4}
                          className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder-white/20 outline-none focus:border-primary/50"
                        />
                      </div>
                      <input
                        type="text"
                        placeholder="Name on Card"
                        className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder-white/20 outline-none focus:border-primary/50"
                      />
                    </div>
                  )}

                  <p className="text-white/30 text-xs mt-4 flex items-center gap-1">
                    <Shield className="w-3 h-3" />
                    {t.checkout_secure_note}
                  </p>
                </div>

                {/* Payment Gateway Selector */}
                <div className="space-y-2 mb-3">
                  <p className="text-white/50 text-xs font-medium uppercase tracking-wider">Payment Gateway</p>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedGateway("thawani")}
                      className={`flex items-center gap-2 px-3 py-2.5 rounded-xl border text-sm font-medium transition-all ${
                        selectedGateway === "thawani"
                          ? "border-primary/60 bg-primary/10 text-primary"
                          : "border-white/10 bg-white/3 text-white/50 hover:border-white/20"
                      }`}
                    >
                      <CreditCard className="w-4 h-4 shrink-0" />
                      <span>Thawani Pay</span>
                      {selectedGateway === "thawani" && <CheckCircle className="w-3.5 h-3.5 ml-auto" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedGateway("paypal")}
                      className={`flex items-center gap-2 px-3 py-2.5 rounded-xl border text-sm font-medium transition-all ${
                        selectedGateway === "paypal"
                          ? "border-[#003087]/60 bg-[#003087]/10 text-[#009cde]"
                          : "border-white/10 bg-white/3 text-white/50 hover:border-white/20"
                      }`}
                    >
                      <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0 fill-current"><path d="M7.076 21.337H2.47a.641.641 0 0 1-.633-.74L4.944.901C5.026.382 5.474 0 5.998 0h7.46c2.57 0 4.578.543 5.69 1.81 1.01 1.15 1.304 2.42 1.012 4.287-.023.143-.047.288-.077.437-.983 5.05-4.349 6.797-8.647 6.797h-2.19c-.524 0-.968.382-1.05.9l-1.12 7.106zm14.146-14.42a3.35 3.35 0 0 0-.607-.541c-.013.076-.026.175-.041.26-.93 4.778-4.005 7.201-9.138 7.201h-2.19a.563.563 0 0 0-.556.479l-1.187 7.527h-.506l-.24 1.516a.56.56 0 0 0 .554.647h3.882c.46 0 .85-.334.922-.788.06-.26.76-4.852.816-5.09a.932.932 0 0 1 .923-.788h.58c3.76 0 6.705-1.528 7.565-5.946.36-1.847.174-3.388-.777-4.477z"/></svg>
                      <span>PayPal</span>
                      {selectedGateway === "paypal" && <CheckCircle className="w-3.5 h-3.5 ml-auto" />}
                    </button>
                  </div>
                </div>
                {/* Gateway status indicator */}
                {selectedGateway === "thawani" && thawaniConfig.data && (
                  <div className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium mb-2 ${
                    thawaniConfig.data.configured
                      ? "bg-green-500/10 border border-green-500/20 text-green-400"
                      : "bg-yellow-500/10 border border-yellow-500/20 text-yellow-400"
                  }`}>
                    <div className={`w-2 h-2 rounded-full ${
                      thawaniConfig.data.configured ? "bg-green-400" : "bg-yellow-400"
                    }`} />
                    {thawaniConfig.data.configured
                      ? `Thawani Pay — ${thawaniConfig.data.mode === "test" ? "Test Mode" : "Live"}`
                      : "Demo Mode — No real charge"}
                  </div>
                )}
                {selectedGateway === "paypal" && (
                  <div className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium mb-2 bg-[#003087]/10 border border-[#003087]/30 text-[#009cde]">
                    <div className="w-2 h-2 rounded-full bg-[#009cde]" />
                    PayPal — Pay in USD (converted from OMR)
                  </div>
                )}
                {/* Offline queued confirmation */}
                {isQueued && (
                  <div className="w-full flex items-center justify-center gap-2 py-4 rounded-xl bg-yellow-500/20 border border-yellow-500/40 text-yellow-400 font-semibold text-sm">
                    <Clock className="w-4 h-4 shrink-0" />
                    Order saved — will complete when you reconnect
                  </div>
                )}
                {!isQueued && (
                  <button
                    onClick={handlePay}
                    disabled={isRedirecting || createOrder.isPending || createThawaniSessionMut.isPending || createPayPalOrderMut.isPending}
                    className={`w-full flex items-center justify-center gap-2 py-4 rounded-xl font-bold hover:opacity-90 transition-opacity glow-accent disabled:opacity-60 ${
                      selectedGateway === "paypal"
                        ? "bg-[#003087] text-white"
                        : "bg-primary text-primary-foreground"
                    }`}
                  >
                    {(isRedirecting || createOrder.isPending || createThawaniSessionMut.isPending || createPayPalOrderMut.isPending) ? (
                      <>
                        <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        {createPayPalOrderMut.isPending ? "Connecting to PayPal..." : createThawaniSessionMut.isPending ? "Connecting to Thawani..." : "Processing..."}
                      </>
                    ) : isOffline ? (
                      <>
                        <WifiOff className="w-4 h-4" />
                        Save Order (Offline) — {total.toFixed(3)} {t.common_omr}
                      </>
                    ) : selectedGateway === "paypal" ? (
                      <>
                        <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current"><path d="M7.076 21.337H2.47a.641.641 0 0 1-.633-.74L4.944.901C5.026.382 5.474 0 5.998 0h7.46c2.57 0 4.578.543 5.69 1.81 1.01 1.15 1.304 2.42 1.012 4.287-.023.143-.047.288-.077.437-.983 5.05-4.349 6.797-8.647 6.797h-2.19c-.524 0-.968.382-1.05.9l-1.12 7.106zm14.146-14.42a3.35 3.35 0 0 0-.607-.541c-.013.076-.026.175-.041.26-.93 4.778-4.005 7.201-9.138 7.201h-2.19a.563.563 0 0 0-.556.479l-1.187 7.527h-.506l-.24 1.516a.56.56 0 0 0 .554.647h3.882c.46 0 .85-.334.922-.788.06-.26.76-4.852.816-5.09a.932.932 0 0 1 .923-.788h.58c3.76 0 6.705-1.528 7.565-5.946.36-1.847.174-3.388-.777-4.477z"/></svg>
                        Pay with PayPal — {total.toFixed(3)} {t.common_omr}
                      </>
                    ) : (
                      <>
                        <Zap className="w-4 h-4" />
                        {thawaniConfig.data?.configured ? "Pay with Thawani" : t.checkout_pay_now} — {total.toFixed(3)} {t.common_omr}
                      </>
                    )}
                  </button>
                )}
                {/* Test card hint in test/demo mode */}
                {thawaniConfig.data && !thawaniConfig.data.configured && (
                  <p className="text-white/30 text-xs text-center mt-2">
                    Online payment is currently unavailable.
                  </p>
                )}
                {thawaniConfig.data?.configured && thawaniConfig.data.mode === "test" && (
                  <p className="text-white/30 text-xs text-center mt-2">
                    Test card: 4111 1111 1111 1111 · Exp: 12/25 · CVV: 100
                  </p>
                )}
              </>
            )}

            {/* WhatsApp help */}
            <div className="text-center">
              <a
                href={`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(whatsappMsg)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-[#25D366] text-sm hover:text-[#20bd5a] transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                {t.checkout_whatsapp_help}
              </a>
            </div>
          </div>

          {/* Order Summary */}
          <div>
            <div className="sticky top-24 bg-[#14141C] rounded-2xl p-5 border border-white/8">
              <h3 className="font-bold text-white mb-4">{t.checkout_order_summary}</h3>
              <div className="flex items-center gap-3 mb-4 pb-4 border-b border-white/5">
                <img
                  src={event.imageUrl || "https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?w=200&q=75&fm=webp&auto=format"}
                  alt={event.title}
                  className="w-16 h-16 rounded-xl object-cover"
                  loading="lazy"
                  decoding="async"
                />
                <div>
                  <div className="font-semibold text-white text-sm line-clamp-2">{event.title}</div>
                  <div className="text-white/70 text-xs mt-0.5">
                    {new Date(event.date).toLocaleDateString()}
                  </div>
                </div>
              </div>

              {/* Line items */}
              <div className="space-y-2 mb-4">
                {Object.entries(tierQty)
                  .filter(([, qty]) => qty > 0)
                  .map(([tierId, qty]) => {
                    const tier = tiers.find((t) => t.id === Number(tierId));
                    return (
                      <div key={tierId} className="flex justify-between text-sm">
                        <span className="text-white/60">{tier?.name} × {qty}</span>
                        <span className="text-white">{(Number(tier?.price ?? 0) * qty).toFixed(3)} {t.common_omr}</span>
                      </div>
                    );
                  })}
              </div>

              <div className="border-t border-white/5 pt-3 space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-white/50">{t.checkout_subtotal}</span>
                  <span className="text-white">{subtotal.toFixed(3)} {t.common_omr}</span>
                </div>
                {discount > 0 && (
                  <div className="flex justify-between text-sm">
                    <span className="text-green-400">{t.checkout_discount}</span>
                    <span className="text-green-400">-{discount.toFixed(3)} {t.common_omr}</span>
                  </div>
                )}
                {serviceFee > 0 && (
                  <div className="flex justify-between text-sm">
                    <span className="text-white/50">{t.checkout_service_fee || "Service Fee (3%)"}</span>
                    <span className="text-white/60">{serviceFee.toFixed(3)} {t.common_omr}</span>
                  </div>
                )}
                <div className="flex justify-between font-bold text-base pt-2 border-t border-white/5">
                  <span className="text-white">{t.checkout_total}</span>
                  <span className="text-primary">{total.toFixed(3)} {t.common_omr}</span>
                </div>
              </div>

              {/* Security badges */}
              <div className="mt-4 pt-4 border-t border-white/5">
                <div className="flex items-center justify-center gap-3 flex-wrap">
                  <div className="flex items-center gap-1 text-white/40 text-xs">
                    <Shield className="w-3.5 h-3.5 text-green-400" />
                    <span>SSL Secured</span>
                  </div>
                  <div className="flex items-center gap-1 text-white/40 text-xs">
                    <Lock className="w-3.5 h-3.5 text-blue-400" />
                    <span>PCI Compliant</span>
                  </div>
                  <div className="flex items-center gap-1 text-white/40 text-xs">
                    <User className="w-3.5 h-3.5 text-purple-400" />
                    <span>Thawani Pay</span>
                  </div>
                </div>
                <p className="text-white/30 text-xs text-center mt-2">
                  Your payment is processed securely by Thawani Pay. We never store your card details.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
      {/* Mobile sticky total + pay bar */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-50 bg-[#0B0B0F]/95 backdrop-blur-xl border-t border-white/10 px-4 py-3 flex items-center gap-3">
        <div className="flex-1">
          <div className="text-xs text-white/50">{t.checkout_total}</div>
          <div className="text-white font-bold text-sm">{total.toFixed(3)} <span className="text-white/60 text-xs">{t.common_omr}</span></div>
        </div>
        {step === 1 ? (
          <button
            onClick={handleContinue}
            className="flex items-center gap-2 px-5 py-3 rounded-xl bg-primary text-primary-foreground font-bold text-sm hover:opacity-90 transition-opacity glow-accent"
          >
            {t.checkout_continue}
            <ArrowRight className="w-4 h-4" />
          </button>
        ) : (
          <button
            onClick={handlePay}
            disabled={isRedirecting || createOrder.isPending || createThawaniSessionMut.isPending || createPayPalOrderMut.isPending}
            className="flex items-center gap-2 px-5 py-3 rounded-xl bg-primary text-primary-foreground font-bold text-sm hover:opacity-90 transition-opacity glow-accent disabled:opacity-60"
          >
            {(isRedirecting || createOrder.isPending || createThawaniSessionMut.isPending || createPayPalOrderMut.isPending) ? (
              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <Zap className="w-4 h-4" />
            )}
            {t.checkout_pay_now}
          </button>
        )}
      </div>
      <WhatsAppButton variant="floating" />
    </div>
  );
}
