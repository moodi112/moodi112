import { Helmet } from "react-helmet-async";
import { Link } from "wouter";
import { Clock, MapPin } from "lucide-react";
import { trpc } from "@/lib/trpc";
import Navigation from "../components/Navigation";
import Footer from "../components/Footer";
import { CATEGORIES, EventImage, EventTile, EventTileSkeleton, type EventLike, useEventText } from "../components/EventTile";
import { useLanguage } from "../contexts/LanguageContext";

const COPY = {
  en: {
    featured: "Featured",
    details: "Event details",
    getTickets: "Get tickets",
    allEvents: "All events",
    weekend: "This weekend",
    upcoming: "Coming up",
    categories: "Browse by category",
    empty: "No upcoming events yet. Check back soon.",
    trust: [
      ["Secure checkout", "Pay by card through Thawani, Oman's licensed payment gateway."],
      ["Instant QR tickets", "Tickets arrive by email the moment you pay. Add them to your wallet."],
      ["Help on WhatsApp", "Questions about an event or order? Message us 9am to 11pm, every day."],
    ],
    orgTitle: "Running an event in Oman?",
    orgBody: "Sell tickets, scan guests at the door and see sales live, in Arabic and English.",
    orgCta: "Sell with us",
    heroTitle: "Concerts, festivals and nights out across Oman",
    heroBody: "Find what's on, book in seconds, and get your QR ticket instantly.",
  },
  ar: {
    featured: "مميّزة",
    details: "تفاصيل الفعالية",
    getTickets: "احجز تذكرتك",
    allEvents: "كل الفعاليات",
    weekend: "هذا الأسبوع",
    upcoming: "قريبًا",
    categories: "تصفّح حسب الفئة",
    empty: "لا توجد فعاليات قادمة حاليًا. عُد قريبًا.",
    trust: [
      ["دفع آمن", "ادفع بالبطاقة عبر ثواني، بوابة الدفع المرخّصة في عُمان."],
      ["تذاكر QR فورية", "تصلك التذاكر بالبريد فور الدفع، ويمكنك إضافتها إلى محفظتك."],
      ["مساعدة عبر واتساب", "أسئلة عن فعالية أو طلب؟ راسلنا من 9 صباحًا حتى 11 مساءً يوميًا."],
    ],
    orgTitle: "تنظّم فعالية في عُمان؟",
    orgBody: "بِع التذاكر، وامسح تذاكر الضيوف عند الدخول، وتابع المبيعات مباشرة، بالعربية والإنجليزية.",
    orgCta: "ابدأ البيع معنا",
    heroTitle: "حفلات ومهرجانات وسهرات في كل أنحاء عُمان",
    heroBody: "اكتشف ما يحدث، احجز في ثوانٍ، واستلم تذكرتك فورًا.",
  },
};

export default function Home() {
  const { language, isRTL } = useLanguage();
  const c = COPY[language];
  const tx = useEventText();

  const { data: featured } = trpc.events.featured.useQuery();
  const { data: weekend = [] } = trpc.events.weekend.useQuery();
  const { data: upcoming = [], isLoading } = trpc.events.upcoming.useQuery({ limit: 12 });

  const hero: EventLike | undefined = featured ?? upcoming[0];
  // A full weekend row reads as "this weekend"; otherwise top it up with the
  // next upcoming events so the row never looks empty.
  const weekendList = (weekend as EventLike[]).filter(e => e.id !== hero?.id).slice(0, 4);
  const rowTitle = weekendList.length >= 4 ? c.weekend : c.upcoming;
  const seen = new Set([hero?.id, ...weekendList.map(e => e.id)]);
  const rowEvents = [...weekendList, ...(upcoming as EventLike[]).filter(e => !seen.has(e.id))].slice(0, 4);
  const heroPrice = hero ? tx.price(hero) : null;

  return (
    <div dir={isRTL ? "rtl" : "ltr"} className="min-h-screen bg-background">
      <Helmet>
        <title>Oman Events — Concerts, festivals and nights out in Oman</title>
        <meta name="description" content="Discover and book the best events in Oman. Instant QR tickets and secure checkout." />
      </Helmet>

      <Navigation />

      <main className="pt-16">
        {/* Hero: the featured event, or a plain intro while there are none */}
        <section className="container py-12 lg:py-16 flex flex-wrap gap-12 items-center">
          {hero ? (
            <>
              <div className="flex-[1_1_440px] min-w-0 flex flex-col gap-6">
                <p className="section-tag">{c.featured} · {tx.shortDate(hero.date)}</p>
                <h1 className="text-5xl lg:text-[64px] font-bold leading-[1.02] tracking-[-0.03em]">{tx.title(hero)}</h1>
                {tx.tagline(hero) && (
                  <p className="text-lg leading-relaxed text-muted-foreground max-w-xl">{tx.tagline(hero)}</p>
                )}
                <div className="flex flex-wrap gap-5 text-[15px] text-foreground/85">
                  {tx.venue(hero) && (
                    <span className="flex items-center gap-2"><MapPin className="w-4 h-4" aria-hidden="true" />{tx.venue(hero)}</span>
                  )}
                  <span className="flex items-center gap-2"><Clock className="w-4 h-4" aria-hidden="true" />{tx.time(hero.date)}</span>
                </div>
                <div className="flex flex-wrap gap-3 mt-2">
                  <Link href={`/checkout/${hero.slug}`}
                    className="h-[52px] px-7 rounded-full bg-primary text-primary-foreground font-semibold text-base flex items-center hover:bg-accent transition-colors hover:text-primary-foreground">
                    {c.getTickets}{heroPrice && ` · ${tx.from} ${heroPrice} ${tx.currency}`}
                  </Link>
                  <Link href={`/events/${hero.slug}`}
                    className="h-[52px] px-6 rounded-full border border-border text-foreground font-medium text-base flex items-center hover:border-primary/60 hover:text-foreground">
                    {c.details}
                  </Link>
                </div>
              </div>
              <Link href={`/events/${hero.slug}`} className="flex-[1_1_520px] min-w-0 aspect-[4/3] rounded-3xl overflow-hidden border border-border relative" aria-label={tx.title(hero)}>
                <EventImage src={hero.imageUrl} alt="" className="absolute inset-0 w-full h-full" />
              </Link>
            </>
          ) : (
            <div className="flex flex-col gap-6 max-w-3xl">
              <h1 className="text-5xl lg:text-[64px] font-bold leading-[1.02] tracking-[-0.03em]">{c.heroTitle}</h1>
              <p className="text-lg text-muted-foreground">{c.heroBody}</p>
              <Link href="/events" className="self-start h-[52px] px-7 rounded-full bg-primary text-primary-foreground font-semibold flex items-center hover:bg-accent hover:text-primary-foreground">
                {c.allEvents}
              </Link>
            </div>
          )}
        </section>

        <section className="container pb-16">
          <div className="flex items-baseline justify-between gap-4 mb-6 flex-wrap">
            <h2 className="text-[32px] font-bold">{rowTitle}</h2>
            <Link href="/events" className="text-[15px]">{c.allEvents} {isRTL ? "←" : "→"}</Link>
          </div>
          {isLoading ? (
            <div className="grid grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-6" aria-busy="true">
              {[0, 1, 2, 3].map(i => <EventTileSkeleton key={i} />)}
            </div>
          ) : rowEvents.length > 0 ? (
            <div className="grid grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-6">
              {rowEvents.map(e => <EventTile key={e.id} event={e} />)}
            </div>
          ) : (
            <p className="text-muted-foreground py-8">{c.empty}</p>
          )}
        </section>

        <section className="container pb-16">
          <h2 className="text-[32px] font-bold mb-5">{c.categories}</h2>
          <div className="flex flex-wrap gap-2.5">
            {CATEGORIES.map(cat => (
              <Link key={cat} href={`/events?category=${encodeURIComponent(cat)}`}
                className="h-11 px-5 rounded-full border border-border bg-card text-foreground text-[15px] flex items-center hover:border-primary/60 hover:text-foreground">
                {tx.category(cat)}
              </Link>
            ))}
          </div>
        </section>

        {/* Trust strip: only claims the product actually delivers */}
        <section className="border-y border-border bg-sidebar">
          <div className="container py-10 grid gap-8 grid-cols-[repeat(auto-fit,minmax(240px,1fr))]">
            {c.trust.map(([title, body]) => (
              <div key={title} className="flex flex-col gap-2">
                <h3 className="text-lg font-semibold">{title}</h3>
                <p className="text-[15px] leading-relaxed text-muted-foreground">{body}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="container py-16">
          <div className="rounded-3xl border border-primary/25 bg-[#17150f] p-8 sm:p-12 flex flex-wrap gap-6 items-center justify-between">
            <div className="flex flex-col gap-2.5 max-w-xl">
              <h2 className="text-[32px] font-bold">{c.orgTitle}</h2>
              <p className="text-[17px] leading-relaxed text-[#c9c3b4]">{c.orgBody}</p>
            </div>
            <Link href="/organizers" className="h-[52px] px-7 rounded-full bg-foreground text-background font-semibold flex items-center hover:bg-primary hover:text-primary-foreground transition-colors">
              {c.orgCta}
            </Link>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
