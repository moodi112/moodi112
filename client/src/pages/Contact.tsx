import { useState } from "react";
import { Helmet } from "react-helmet-async";
import { trpc } from "@/lib/trpc";
import { CheckCircle, Mail, MessageCircle } from "lucide-react";
import Navigation from "../components/Navigation";
import Footer from "../components/Footer";
import { useLanguage } from "../contexts/LanguageContext";

const WHATSAPP_NUMBER = "97655228";

const COPY = {
  en: {
    title: "Contact us",
    intro: "Questions about an event, an order or working with us? WhatsApp is fastest; we reply 9am to 11pm, every day.",
    name: "Name",
    email: "Email",
    message: "Message",
    namePh: "Your name",
    messagePh: "How can we help?",
    send: "Send message",
    sending: "Sending…",
    sentTitle: "Message sent",
    sentBody: "Thanks for getting in touch. We'll reply by email as soon as we can.",
    again: "Send another message",
    failed: "We couldn't send your message. Please try again, or message us on WhatsApp.",
  },
  ar: {
    title: "تواصل معنا",
    intro: "أسئلة عن فعالية أو طلب أو التعاون معنا؟ واتساب هو الأسرع؛ نرد من 9 صباحًا حتى 11 مساءً يوميًا.",
    name: "الاسم",
    email: "البريد الإلكتروني",
    message: "الرسالة",
    namePh: "اسمك",
    messagePh: "كيف يمكننا مساعدتك؟",
    send: "إرسال",
    sending: "جارٍ الإرسال…",
    sentTitle: "تم إرسال رسالتك",
    sentBody: "شكرًا لتواصلك. سنرد عليك بالبريد في أقرب وقت.",
    again: "إرسال رسالة أخرى",
    failed: "تعذّر إرسال رسالتك. حاول مرة أخرى أو راسلنا عبر واتساب.",
  },
};

const field =
  "w-full rounded-2xl border border-border bg-card px-4 py-3.5 text-base text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary";

export default function Contact() {
  const { language, isRTL } = useLanguage();
  const c = COPY[language];
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const submitMutation = trpc.contact.submit.useMutation({
    onSuccess: () => {
      setSubmitted(true);
      setName("");
      setEmail("");
      setMessage("");
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitMutation.mutate({ name: name.trim(), email: email.trim(), message: message.trim() });
  };

  return (
    <div dir={isRTL ? "rtl" : "ltr"} className="min-h-screen bg-background">
      <Helmet>
        <title>Contact — Oman Events</title>
        <meta name="description" content="Get in touch with the Oman Events team by WhatsApp, email or the contact form." />
      </Helmet>
      <Navigation />

      <main className="pt-16">
        <div className="container py-14 flex flex-wrap gap-14">
          <section className="flex-[1_1_360px] min-w-0 flex flex-col gap-6">
            <h1 className="text-5xl font-bold tracking-[-0.03em]">{c.title}</h1>
            <p className="text-lg leading-relaxed text-muted-foreground max-w-md">{c.intro}</p>
            <div className="flex flex-col gap-3">
              <a href={`https://wa.me/${WHATSAPP_NUMBER}`} target="_blank" rel="noopener noreferrer"
                className="self-start h-12 px-6 rounded-full bg-primary text-primary-foreground font-semibold flex items-center gap-2 hover:bg-accent hover:text-primary-foreground">
                <MessageCircle className="w-4 h-4" aria-hidden="true" /> WhatsApp
              </a>
              <a href="mailto:hello@omanevents.live" className="self-start h-12 flex items-center gap-2 text-foreground hover:text-primary">
                <Mail className="w-4 h-4 text-primary" aria-hidden="true" /> hello@omanevents.live
              </a>
            </div>
          </section>

          <section className="flex-[1_1_440px] min-w-0">
            {submitted ? (
              <div className="rounded-3xl border border-border bg-card p-8 flex flex-col items-start gap-4" role="status">
                <CheckCircle className="w-10 h-10 text-primary" aria-hidden="true" />
                <h2 className="text-2xl font-bold">{c.sentTitle}</h2>
                <p className="text-muted-foreground leading-relaxed">{c.sentBody}</p>
                <button type="button" onClick={() => setSubmitted(false)} className="h-11 text-primary hover:text-accent">
                  {c.again}
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="flex flex-col gap-5">
                <label className="flex flex-col gap-2">
                  <span className="text-[15px] font-medium">{c.name}</span>
                  <input type="text" required maxLength={255} autoComplete="name" value={name}
                    onChange={e => setName(e.target.value)} placeholder={c.namePh} className={field} />
                </label>
                <label className="flex flex-col gap-2">
                  <span className="text-[15px] font-medium">{c.email}</span>
                  <input type="email" required maxLength={255} autoComplete="email" dir="ltr" value={email}
                    onChange={e => setEmail(e.target.value)} placeholder="you@example.com" className={field} />
                </label>
                <label className="flex flex-col gap-2">
                  <span className="text-[15px] font-medium">{c.message}</span>
                  <textarea required rows={6} maxLength={2000} value={message}
                    onChange={e => setMessage(e.target.value)} placeholder={c.messagePh} className={`${field} resize-y`} />
                </label>
                {submitMutation.isError && (
                  <p role="alert" className="text-sm text-destructive">{c.failed}</p>
                )}
                <button type="submit" disabled={submitMutation.isPending}
                  className="self-start h-[52px] px-8 rounded-full bg-primary text-primary-foreground font-semibold hover:bg-accent transition-colors disabled:opacity-60">
                  {submitMutation.isPending ? c.sending : c.send}
                </button>
              </form>
            )}
          </section>
        </div>
      </main>
      <Footer />
    </div>
  );
}
