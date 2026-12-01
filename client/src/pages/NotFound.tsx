import { Helmet } from "react-helmet-async";
import { Link } from "wouter";
import Navigation from "../components/Navigation";
import Footer from "../components/Footer";
import { useLanguage } from "../contexts/LanguageContext";

const COPY = {
  en: { title: "Page not found", body: "That page doesn't exist or has moved.", events: "Browse events", home: "Go home" },
  ar: { title: "الصفحة غير موجودة", body: "هذه الصفحة غير موجودة أو تم نقلها.", events: "تصفّح الفعاليات", home: "الرئيسية" },
};

export default function NotFound() {
  const { language, isRTL } = useLanguage();
  const c = COPY[language];
  return (
    <div dir={isRTL ? "rtl" : "ltr"} className="min-h-screen bg-background">
      <Helmet>
        <title>{c.title} — Oman Events</title>
        <meta name="robots" content="noindex" />
      </Helmet>
      <Navigation />
      <main className="container pt-40 pb-24 flex flex-col items-start gap-6">
        <p className="section-tag">404</p>
        <h1 className="text-5xl font-bold tracking-[-0.03em]">{c.title}</h1>
        <p className="text-lg text-muted-foreground">{c.body}</p>
        <div className="flex flex-wrap gap-3">
          <Link href="/events" className="h-[52px] px-7 rounded-full bg-primary text-primary-foreground font-semibold flex items-center hover:bg-accent hover:text-primary-foreground">
            {c.events}
          </Link>
          <Link href="/" className="h-[52px] px-6 rounded-full border border-border text-foreground flex items-center hover:border-primary/60 hover:text-foreground">
            {c.home}
          </Link>
        </div>
      </main>
      <Footer />
    </div>
  );
}
