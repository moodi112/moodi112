import { trpc } from "@/lib/trpc";
import { CheckCircle, Loader2, XCircle, AlertTriangle } from "lucide-react";
import { useEffect, useState } from "react";
import { useLocation, useSearch } from "wouter";
import Navigation from "../components/Navigation";

type VerifyState = "verifying" | "success" | "pending" | "cancelled" | "error";

export default function PaymentSuccess() {
  const searchStr = useSearch();
  const params = new URLSearchParams(searchStr);
  const sessionId = params.get("session_id") ?? "";
  const orderRef = params.get("ref") ?? "";

  const [, navigate] = useLocation();
  const [state, setState] = useState<VerifyState>("verifying");
  const [errorMsg, setErrorMsg] = useState("");
  const [attempts, setAttempts] = useState(0);

  const verifyPayment = trpc.checkout.verifyThawaniPayment.useMutation();

  useEffect(() => {
    if (!sessionId || !orderRef) {
      setState("error");
      setErrorMsg("Missing payment session information.");
      return;
    }

    const doVerify = async () => {
      try {
        const result = await verifyPayment.mutateAsync({
          sessionId,
          orderReference: orderRef,
        });

        if (result.success) {
          setState("success");
          // Redirect to confirmation page after a short delay
          setTimeout(() => navigate(`/confirmation/${result.reference}`), 1500);
        } else if ((result as any).cancelled) {
          setState("cancelled");
        } else if ((result as any).pending) {
          // Retry up to 5 times with 2s delay
          if (attempts < 5) {
            setAttempts((a) => a + 1);
            setTimeout(doVerify, 2000);
          } else {
            setState("pending");
          }
        }
      } catch (err: any) {
        setState("error");
        setErrorMsg(err.message || "Payment verification failed. Please contact support.");
      }
    };

    doVerify();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <div className="container pt-32 pb-16 flex flex-col items-center justify-center min-h-[70vh]">
        {state === "verifying" && (
          <div className="text-center space-y-6">
            <div className="w-20 h-20 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center mx-auto">
              <Loader2 className="w-10 h-10 text-primary animate-spin" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white mb-2">Verifying Payment</h1>
              <p className="text-white/50">
                {attempts > 0
                  ? `Querying Thawani API directly... (attempt ${attempts + 1}/6)`
                  : "Confirming your payment securely with Thawani..."}
              </p>
              <p className="text-white/30 text-xs mt-2">
                Payment is verified server-side by querying Thawani directly — not from the browser redirect alone.
              </p>
            </div>
            <div className="flex items-center justify-center gap-1">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="w-2 h-2 rounded-full bg-primary/60 animate-bounce"
                  style={{ animationDelay: `${i * 0.15}s` }}
                />
              ))}
            </div>
          </div>
        )}

        {state === "success" && (
          <div className="text-center space-y-6">
            <div className="w-20 h-20 rounded-full bg-green-500/10 border border-green-500/30 flex items-center justify-center mx-auto">
              <CheckCircle className="w-10 h-10 text-green-400" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white mb-2">Payment Confirmed!</h1>
              <p className="text-white/50">Thawani confirmed your payment. Redirecting to your tickets…</p>
              <p className="text-white/30 text-xs mt-2">
                Your payment was verified server-side via Thawani's API.
              </p>
            </div>
          </div>
        )}

        {state === "cancelled" && (
          <div className="text-center space-y-6 max-w-md">
            <div className="w-20 h-20 rounded-full bg-red-500/10 border border-red-500/30 flex items-center justify-center mx-auto">
              <XCircle className="w-10 h-10 text-red-400" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white mb-2">Payment Cancelled</h1>
              <p className="text-white/50 mb-6">
                Your payment was cancelled. No charge has been made. You can try again or reserve via WhatsApp.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <button
                onClick={() => window.history.back()}
                className="px-6 py-3 rounded-xl bg-white/10 hover:bg-white/15 text-white font-semibold transition-all"
              >
                ← Try Again
              </button>
              <a
                href={`https://wa.me/97655228?text=${encodeURIComponent(`Hi! I need help completing my ticket purchase. Order ref: ${orderRef}`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="px-6 py-3 rounded-xl bg-[#25D366] hover:bg-[#20bd5a] text-white font-semibold transition-all flex items-center gap-2 justify-center"
              >
                <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/><path d="M12 0C5.373 0 0 5.373 0 12c0 2.123.555 4.116 1.529 5.845L.057 23.547a.5.5 0 0 0 .609.61l5.77-1.497A11.95 11.95 0 0 0 12 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 22c-1.885 0-3.65-.518-5.163-1.42l-.37-.22-3.827.993.996-3.742-.241-.386A9.96 9.96 0 0 1 2 12C2 6.477 6.477 2 12 2s10 4.477 10 10-4.477 10-10 10z"/></svg>
                WhatsApp Support
              </a>
            </div>
          </div>
        )}

        {state === "pending" && (
          <div className="text-center space-y-6 max-w-md">
            <div className="w-20 h-20 rounded-full bg-yellow-500/10 border border-yellow-500/30 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-10 h-10 text-yellow-400" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white mb-2">Payment Pending</h1>
              <p className="text-white/50 mb-2">
                Your payment is still being processed. Please check your email for confirmation.
              </p>
              <p className="text-white/30 text-sm">Order reference: <span className="text-white/60 font-mono">{orderRef}</span></p>
            </div>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <button
                onClick={() => navigate(`/confirmation/${orderRef}`)}
                className="px-6 py-3 rounded-xl bg-primary hover:opacity-90 text-primary-foreground font-semibold transition-all"
              >
                View Order Status
              </button>
              <a
                href={`https://wa.me/97655228?text=${encodeURIComponent(`Hi! My payment is pending for order ${orderRef}. Can you help?`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="px-6 py-3 rounded-xl bg-[#25D366] hover:bg-[#20bd5a] text-white font-semibold transition-all"
              >
                WhatsApp Support
              </a>
            </div>
          </div>
        )}

        {state === "error" && (
          <div className="text-center space-y-6 max-w-md">
            <div className="w-20 h-20 rounded-full bg-red-500/10 border border-red-500/30 flex items-center justify-center mx-auto">
              <XCircle className="w-10 h-10 text-red-400" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white mb-2">Verification Error</h1>
              <p className="text-white/50 mb-2">{errorMsg}</p>
              {orderRef && (
                <p className="text-white/30 text-sm">Order reference: <span className="text-white/60 font-mono">{orderRef}</span></p>
              )}
            </div>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <button
                onClick={() => window.location.reload()}
                className="px-6 py-3 rounded-xl bg-white/10 hover:bg-white/15 text-white font-semibold transition-all"
              >
                Retry
              </button>
              <a
                href={`https://wa.me/97655228?text=${encodeURIComponent(`Hi! I had a payment issue. Order ref: ${orderRef || "unknown"}. Error: ${errorMsg}`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="px-6 py-3 rounded-xl bg-[#25D366] hover:bg-[#20bd5a] text-white font-semibold transition-all"
              >
                WhatsApp Support
              </a>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
