import { MessageCircle } from "lucide-react";
import { useLanguage } from "../contexts/LanguageContext";

const WHATSAPP_NUMBER = "97655228";

interface WhatsAppButtonProps {
  message?: string;
  label?: string;
  variant?: "floating" | "inline" | "reserve";
  className?: string;
}

export default function WhatsAppButton({
  message,
  label,
  variant = "floating",
  className = "",
}: WhatsAppButtonProps) {
  const { t } = useLanguage();
  const defaultMessage = message || "Hello! I'd like to know more about events on Oman Events.";
  const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(defaultMessage)}`;

  if (variant === "floating") {
    return (
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className={`fixed bottom-6 right-6 z-40 w-14 h-14 rounded-full bg-[#25D366] hover:bg-[#20bd5a] shadow-lg hover:shadow-[#25D366]/40 flex items-center justify-center transition-all hover:scale-110 ${className}`}
        aria-label="WhatsApp Support"
      >
        <MessageCircle className="w-7 h-7 text-white fill-white" />
      </a>
    );
  }

  if (variant === "reserve") {
    return (
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className={`whatsapp-btn px-5 py-3 text-sm font-bold ${className}`}
      >
        <MessageCircle className="w-4 h-4 fill-white" />
        {label || t.event_whatsapp_reserve}
      </a>
    );
  }

  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className={`flex items-center gap-2 text-[#25D366] hover:text-[#20bd5a] text-sm font-medium transition-colors ${className}`}
    >
      <MessageCircle className="w-4 h-4" />
      {label || t.checkout_whatsapp_help}
    </a>
  );
}
