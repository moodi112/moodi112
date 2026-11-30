import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { CheckCircle, XCircle, MessageCircle } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { Helmet } from "react-helmet-async";

type State = "capturing" | "success" | "error";

// PayPal brand SVG icon
function PayPalIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor">
      <path d="M7.076 21.337H2.47a.641.641 0 0 1-.633-.74L4.944.901C5.026.382 5.474 0 5.998 0h7.46c2.57 0 4.578.543 5.69 1.81 1.01 1.15 1.304 2.42 1.012 4.287-.023.143-.047.288-.077.437-.983 5.05-4.349 6.797-8.647 6.797h-2.19c-.524 0-.968.382-1.05.9l-1.12 7.106zm14.146-14.42a3.35 3.35 0 0 0-.607-.541c-.013.076-.026.175-.041.26-.93 4.778-4.005 7.201-9.138 7.201h-2.19a.563.563 0 0 0-.556.479l-1.187 7.527h-.506l-.24 1.516a.56.56 0 0 0 .554.647h3.882c.46 0 .85-.334.922-.788.06-.26.76-4.852.816-5.09a.932.932 0 0 1 .923-.788h.58c3.76 0 6.705-1.528 7.565-5.946.36-1.847.174-3.388-.777-4.477z" />
    </svg>
  );
}

export default function PayPalSuccess() {
  const [, navigate] = useLocation();
  const [state, setState] = useState<State>("capturing");
  const [errorMsg, setErrorMsg] = useState("");
  const [orderRef, setOrderRef] = useState("");
  const [dots, setDots] = useState(".");

  const capture = trpc.checkout.capturePayPalOrder.useMutation();

  // Animated ellipsis for the loading message
  useEffect(() => {
    if (state !== "capturing") return;
    const id = setInterval(() => {
      setDots((d) => (d.length >= 3 ? "." : d + "."));
    }, 500);
    return () => clearInterval(id);
  }, [state]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const paypalOrderId = params.get("token");
    const ref = params.get("ref") ?? "";
    setOrderRef(ref);

    if (!paypalOrderId || !ref) {
      setState("error");
      setErrorMsg("Missing payment parameters. Please contact support.");
      return;
    }

    capture.mutate(
      { paypalOrderId, orderReference: ref },
      {
        onSuccess: (data) => {
          if (data.success) {
            setState("success");
            setTimeout(() => navigate(`/confirmation/${ref}`), 2500);
          } else {
            setState("error");
            setErrorMsg("Payment could not be confirmed. Please contact support.");
          }
        },
        onError: (err) => {
          setState("error");
          setErrorMsg(err.message || "Payment capture failed.");
        },
      }
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="min-h-screen bg-[#0a0a0f] flex items-center justify-center p-6 overflow-hidden">
      <Helmet>
        <title>PayPal Payment — Oman Events</title>
      </Helmet>

      {/* Ambient background glow */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div
          className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full blur-[120px] opacity-20 transition-colors duration-1000 ${
            state === "capturing"
              ? "bg-[#003087]"
              : state === "success"
              ? "bg-emerald-600"
              : "bg-red-700"
          }`}
        />
      </div>

      <div className="relative text-center space-y-8 max-w-sm w-full">

        {/* ── CAPTURING STATE ── */}
        {state === "capturing" && (
          <div className="animate-in fade-in duration-500">
            {/* Triple-ring spinner */}
            <div className="relative w-28 h-28 mx-auto mb-8">
              {/* Outer ring — slow */}
              <span className="absolute inset-0 rounded-full border-2 border-[#003087]/20 border-t-[#003087] animate-spin" style={{ animationDuration: "2s" }} />
              {/* Middle ring — medium */}
              <span className="absolute inset-3 rounded-full border-2 border-[#009cde]/15 border-t-[#009cde] animate-spin" style={{ animationDuration: "1.4s", animationDirection: "reverse" }} />
              {/* Inner ring — fast */}
              <span className="absolute inset-6 rounded-full border-2 border-[#003087]/10 border-t-[#003087]/60 animate-spin" style={{ animationDuration: "0.9s" }} />
              {/* PayPal icon in centre */}
              <div className="absolute inset-0 flex items-center justify-center">
                <PayPalIcon className="w-8 h-8 text-[#009cde]" />
              </div>
            </div>

            <h1 className="text-2xl font-bold text-white mb-3">
              Confirming Payment{dots}
            </h1>
            <p className="text-white/40 text-sm leading-relaxed">
              We're securely confirming your PayPal payment.<br />
              Please don't close this page.
            </p>

            {/* Progress bar */}
            <div className="mt-8 h-1 w-full bg-white/5 rounded-full overflow-hidden">
              <div className="h-full bg-gradient-to-r from-[#003087] to-[#009cde] rounded-full animate-[progress_3s_ease-in-out_infinite]" />
            </div>
          </div>
        )}

        {/* ── SUCCESS STATE ── */}
        {state === "success" && (
          <div className="animate-in fade-in zoom-in-95 duration-500">
            {/* Pulsing success ring */}
            <div className="relative w-28 h-28 mx-auto mb-8">
              <span className="absolute inset-0 rounded-full bg-emerald-500/10 animate-ping" style={{ animationDuration: "1.5s" }} />
              <div className="absolute inset-0 rounded-full border-2 border-emerald-500/40 flex items-center justify-center bg-emerald-500/10">
                <CheckCircle className="w-12 h-12 text-emerald-400" />
              </div>
            </div>

            <h1 className="text-2xl font-bold text-white mb-2">Payment Confirmed!</h1>
            <p className="text-white/50 text-sm mb-1">
              Your PayPal payment was successful.
            </p>
            <p className="text-white/30 text-xs mb-6">Redirecting to your tickets…</p>

            {orderRef && (
              <p className="text-white/25 text-xs font-mono mb-6">
                Ref: {orderRef}
              </p>
            )}

            {/* Countdown progress bar */}
            <div className="h-1 w-full bg-white/5 rounded-full overflow-hidden mb-6">
              <div className="h-full bg-emerald-500 rounded-full animate-[shrink_2.5s_linear_forwards]" />
            </div>

            <button
              onClick={() => navigate(`/confirmation/${orderRef}`)}
              className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold transition-all"
            >
              View My Tickets →
            </button>
          </div>
        )}

        {/* ── ERROR STATE ── */}
        {state === "error" && (
          <div className="animate-in fade-in zoom-in-95 duration-500">
            <div className="relative w-28 h-28 mx-auto mb-8">
              <div className="absolute inset-0 rounded-full border-2 border-red-500/30 flex items-center justify-center bg-red-500/10">
                <XCircle className="w-12 h-12 text-red-400" />
              </div>
            </div>

            <h1 className="text-2xl font-bold text-white mb-2">Payment Error</h1>
            <p className="text-white/50 text-sm mb-4">{errorMsg}</p>

            {orderRef && (
              <p className="text-white/25 text-xs font-mono mb-6">
                Ref: {orderRef}
              </p>
            )}

            <div className="flex flex-col gap-3">
              <button
                onClick={() => window.history.back()}
                className="w-full py-3 rounded-xl bg-white/8 hover:bg-white/12 text-white font-semibold transition-all border border-white/10"
              >
                ← Go Back
              </button>
              <a
                href={`https://wa.me/97655228?text=${encodeURIComponent(
                  `Hi! I had a PayPal payment issue. Order ref: ${orderRef || "unknown"}. Error: ${errorMsg}`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-3 rounded-xl bg-[#25D366] hover:bg-[#20bd5a] text-white font-semibold transition-all flex items-center justify-center gap-2"
              >
                <MessageCircle className="w-4 h-4" />
                WhatsApp Support
              </a>
            </div>
          </div>
        )}
      </div>

      {/* Keyframe styles */}
      <style>{`
        @keyframes progress {
          0%   { width: 0%; margin-left: 0; }
          50%  { width: 70%; margin-left: 0; }
          100% { width: 0%; margin-left: 100%; }
        }
        @keyframes shrink {
          from { width: 100%; }
          to   { width: 0%; }
        }
      `}</style>
    </div>
  );
}
