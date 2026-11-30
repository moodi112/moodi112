import { XCircle } from "lucide-react";
import { useSearch } from "wouter";
import Navigation from "../components/Navigation";
import { Link } from "wouter";

export default function PaymentCancel() {
  const searchStr = useSearch();
  const params = new URLSearchParams(searchStr);
  const orderRef = params.get("ref") ?? "";

  const waMsg = `Hi! I cancelled my payment for order ${orderRef}. I'd like to try again or reserve via WhatsApp.`;

  return (
    <div className="min-h-screen bg-[#0B0B0F]">
      <Navigation />
      <div className="container pt-32 pb-16 flex flex-col items-center justify-center min-h-[70vh]">
        <div className="text-center space-y-6 max-w-md">
          {/* Icon */}
          <div className="w-20 h-20 rounded-full bg-[#FF3B30]/10 border border-[#FF3B30]/30 flex items-center justify-center mx-auto">
            <XCircle className="w-10 h-10 text-[#FF3B30]" />
          </div>

          {/* Message */}
          <div>
            <h1 className="text-2xl font-bold text-white mb-2">Payment Cancelled</h1>
            <p className="text-white/50 mb-2">
              You cancelled the payment. No charge has been made to your card.
            </p>
            {orderRef && (
              <p className="text-white/30 text-sm">
                Order reference: <span className="text-white/60 font-mono">{orderRef}</span>
              </p>
            )}
          </div>

          {/* Options */}
          <div className="bg-[#14141C] rounded-2xl p-5 border border-white/8 text-left space-y-3">
            <p className="text-white/60 text-sm font-medium">What would you like to do?</p>
            <ul className="space-y-2 text-sm text-white/70">
              <li className="flex items-start gap-2">
                <span className="text-primary mt-0.5">→</span>
                Try again with a different card or payment method
              </li>
              <li className="flex items-start gap-2">
                <span className="text-[#25D366] mt-0.5">→</span>
                Reserve your tickets via WhatsApp — our team will confirm manually
              </li>
              <li className="flex items-start gap-2">
                <span className="text-white/30 mt-0.5">→</span>
                Browse other events
              </li>
            </ul>
          </div>

          {/* CTAs */}
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <button
              onClick={() => window.history.go(-3)}
              className="px-6 py-3 rounded-xl bg-primary hover:opacity-90 text-primary-foreground font-semibold transition-all"
            >
              ← Try Again
            </button>
            <a
              href={`https://wa.me/97655228?text=${encodeURIComponent(waMsg)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="px-6 py-3 rounded-xl bg-[#25D366] hover:bg-[#20bd5a] text-white font-semibold transition-all flex items-center gap-2 justify-center"
            >
              <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current">
                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/>
                <path d="M12 0C5.373 0 0 5.373 0 12c0 2.123.555 4.116 1.529 5.845L.057 23.547a.5.5 0 0 0 .609.61l5.77-1.497A11.95 11.95 0 0 0 12 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 22c-1.885 0-3.65-.518-5.163-1.42l-.37-.22-3.827.993.996-3.742-.241-.386A9.96 9.96 0 0 1 2 12C2 6.477 6.477 2 12 2s10 4.477 10 10-4.477 10-10 10z"/>
              </svg>
              WhatsApp Reserve
            </a>
            <Link
              href="/events"
              className="px-6 py-3 rounded-xl bg-white/10 hover:bg-white/15 text-white font-semibold transition-all text-center"
            >
              Browse Events
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
