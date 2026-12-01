import { ArrowLeft, ArrowRight, Calendar, Clock, MapPin, MessageCircle } from "lucide-react";
import { Link, useParams } from "wouter";
import { Helmet } from "react-helmet-async";
import { trpc } from "@/lib/trpc";
import Navigation from "../components/Navigation";
import Footer from "../components/Footer";
import EventJsonLd from "../components/EventJsonLd";
import { EventImage, EventTile, type EventLike, useEventText } from "../components/EventTile";
import { useLanguage } from "../contexts/LanguageContext";

const WHATSAPP_NUMBER = "97655228";

const COPY = {
  en: {
    back: "All events",
    notFound: "We couldn't find that event.",
    tickets: "Tickets",
    getTickets: "Get tickets",
    soldOut: "Sold out",
    left: (n: number) => `${n} left`,
    free: "Free",
    from: "From",
    ask: "Ask on WhatsApp",
    about: "About this event",
    expect: "What to expect",
    lineup: "Line-up",
    schedule: "Schedule",
    faqs: "Questions",
    related: "You might also like",
    venue: "View venue",
    noTickets: "Tickets aren't on sale yet.",
  },
  ar: {
    back: "كل الفعاليات",
    notFound: "لم نعثر على هذه الفعالية.",
    tickets: "التذاكر",
    getTickets: "احجز تذكرتك",
    soldOut: "نفدت",
    left: (n: number) => `متبقّي ${n}`,
    free: "مجانًا",
    from: "من",
    ask: "اسأل عبر واتساب",
    about: "عن الفعالية",
    expect: "ماذا تتوقّع",
    lineup: "المشاركون",
    schedule: "البرنامج",
    faqs: "أسئلة شائعة",
    related: "قد يعجبك أيضًا",
    venue: "عرض المكان",
    noTickets: "لم تُطرح التذاكر للبيع بعد.",
  },
};

/** Sanitized HTML from the server, or plain text split into paragraphs. */
function Description({ text }: { text: string }) {
  if (/<[a-z][\s\S]*>/i.test(text)) {
    return <div className="tiptap text-[17px]" dangerouslySetInnerHTML={{ __html: text }} />;
  }
  return (
    <div className="flex flex-col gap-4 text-[17px] leading-relaxed text-foreground/85">
      {text.split(/\n{2,}/).map((p, i) => <p key={i}>{p}</p>)}
    </div>
  );
}

export default function EventDetail() {
  const { slug } = useParams<{ slug: string }>();
  const { language, isRTL } = useLanguage();
  const ar = language === "ar";
  const c = COPY[language];
  const tx = useEventText();

  const { data, isLoading, error } = trpc.events.bySlug.useQuery({ slug: slug ?? "" }, { enabled: !!slug });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Navigation />
        <div className="container pt-28 pb-20" aria-busy="true">
          <div className="aspect-[21/9] rounded-3xl skeleton mb-10" />
          <div className="h-12 w-2/3 skeleton mb-4" />
          <div className="h-5 w-1/3 skeleton" />
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div dir={isRTL ? "rtl" : "ltr"} className="min-h-screen bg-background">
        <Navigation />
        <main className="container pt-32 pb-20 flex flex-col items-start gap-6">
          <h1 className="text-4xl font-bold">{c.notFound}</h1>
          <Link href="/events" className="h-11 px-5 rounded-full border border-border flex items-center hover:border-primary/60">{c.back}</Link>
        </main>
        <Footer />
      </div>
    );
  }

  const event = data.event;
  const tiers = data.tiers ?? [];
  const related = (data.related ?? []) as EventLike[];
  const title = tx.title(event);
  const description = (ar && event.descriptionAr) || event.description || "";
  const available = (t: (typeof tiers)[number]) => Math.max(0, t.totalInventory - (t.soldCount ?? 0));
  const onSale = tiers.filter(t => t.isActive !== false);
  const anyAvailable = onSale.some(t => available(t) > 0);
  const lowest = onSale.filter(t => available(t) > 0).map(t => Number(t.price)).sort((a, b) => a - b)[0];
  const priceLabel = (p: number) => (p === 0 ? c.free : `${p.toFixed(3)} ${tx.currency}`);
  const whatsapp = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(`Hi! I'd like to know about "${event.title}"`)}`;
  const Arrow = isRTL ? ArrowRight : ArrowLeft;

  const lineup = event.artistLineup ?? [];
  const schedule = event.schedule ?? [];
  const faqs = event.faqs ?? [];
  const expect = event.whatToExpect ?? [];

  return (
    <div dir={isRTL ? "rtl" : "ltr"} className="min-h-screen bg-background">
      <Helmet>
        <title>{event.title} — Oman Events</title>
        <meta name="description" content={(event.tagline || description.replace(/<[^>]+>/g, "")).slice(0, 160)} />
        <meta property="og:title" content={event.title} />
        {event.imageUrl && <meta property="og:image" content={event.imageUrl} />}
      </Helmet>
      <EventJsonLd
        event={{
          ...event,
          venueCity: event.city,
          venueLat: event.venueLat != null ? Number(event.venueLat) : null,
          venueLng: event.venueLng != null ? Number(event.venueLng) : null,
        }}
        tiers={tiers.map(t => ({ name: t.name, price: t.price, availableInventory: available(t) }))}
      />
      <Navigation />

      <main className="pt-16 pb-28 lg:pb-0">
        <div className="container pt-8">
          <Link href="/events" className="inline-flex items-center gap-2 h-11 text-[15px] text-muted-foreground hover:text-foreground">
            <Arrow className="w-4 h-4" aria-hidden="true" /> {c.back}
          </Link>
        </div>

        <div className="container mt-2">
          <div className="relative aspect-[16/10] sm:aspect-[21/9] rounded-3xl overflow-hidden border border-border">
            <EventImage src={event.imageUrl} alt={title} className="absolute inset-0 w-full h-full" />
          </div>
        </div>

        <div className="container py-10 lg:py-14 flex flex-wrap gap-12 items-start">
          <article className="flex-[999_1_560px] min-w-0 flex flex-col gap-12">
            <header className="flex flex-col gap-5">
              {event.category && <p className="section-tag">{tx.category(event.category)}</p>}
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold leading-[1.04] tracking-[-0.03em]">{title}</h1>
              {tx.tagline(event) && <p className="text-xl text-muted-foreground leading-relaxed">{tx.tagline(event)}</p>}
              <ul className="flex flex-wrap gap-x-6 gap-y-3 text-[15px] text-foreground/85">
                <li className="flex items-center gap-2"><Calendar className="w-4 h-4 text-primary" aria-hidden="true" />{tx.longDate(event.date)}</li>
                <li className="flex items-center gap-2"><Clock className="w-4 h-4 text-primary" aria-hidden="true" />{tx.time(event.date)}</li>
                {tx.venue(event) && (
                  <li className="flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-primary" aria-hidden="true" />
                    {event.venueSlug ? <Link href={`/venues/${event.venueSlug}`}>{tx.venue(event)}</Link> : tx.venue(event)}
                  </li>
                )}
              </ul>
            </header>

            {description && (
              <section className="flex flex-col gap-4">
                <h2 className="text-2xl font-bold">{c.about}</h2>
                <Description text={description} />
              </section>
            )}

            {expect.length > 0 && (
              <section className="flex flex-col gap-4">
                <h2 className="text-2xl font-bold">{c.expect}</h2>
                <ul className="grid gap-3 sm:grid-cols-2">
                  {expect.map((item, i) => (
                    <li key={i} className="rounded-2xl border border-border bg-card p-5 text-[15px] leading-relaxed">
                      {ar ? item.ar : item.en}
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {lineup.length > 0 && (
              <section className="flex flex-col gap-4">
                <h2 className="text-2xl font-bold">{c.lineup}</h2>
                <ul className="flex flex-wrap gap-2.5">
                  {lineup.map((p, i) => (
                    <li key={i} className="h-11 px-5 rounded-full border border-border bg-card flex items-center gap-2 text-[15px]">
                      {p.name}
                      {p.role && <span className="text-muted-foreground text-sm">· {p.role}</span>}
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {schedule.length > 0 && (
              <section className="flex flex-col gap-4">
                <h2 className="text-2xl font-bold">{c.schedule}</h2>
                <ol className="flex flex-col">
                  {schedule.map((s, i) => (
                    <li key={i} className="flex gap-6 py-4 border-b border-border text-[15px]">
                      <span className="w-24 shrink-0 font-semibold text-primary tabular-nums">{s.time}</span>
                      <span>{(ar && s.actAr) || s.act}</span>
                    </li>
                  ))}
                </ol>
              </section>
            )}

            {faqs.length > 0 && (
              <section className="flex flex-col gap-4">
                <h2 className="text-2xl font-bold">{c.faqs}</h2>
                <div className="flex flex-col">
                  {faqs.map((f, i) => (
                    <details key={i} className="group border-b border-border py-4">
                      <summary className="cursor-pointer list-none flex justify-between gap-4 text-[17px] font-medium min-h-11 items-center">
                        {(ar && f.qAr) || f.q}
                        <span className="text-primary text-xl leading-none group-open:rotate-45 transition-transform" aria-hidden="true">+</span>
                      </summary>
                      <p className="pt-2 text-[15px] leading-relaxed text-muted-foreground">{(ar && f.aAr) || f.a}</p>
                    </details>
                  ))}
                </div>
              </section>
            )}
          </article>

          {/* Ticket panel */}
          <aside id="tickets" className="flex-[1_1_340px] min-w-0 lg:sticky lg:top-24 rounded-3xl border border-border bg-card p-6 flex flex-col gap-5">
            <h2 className="text-2xl font-bold">{c.tickets}</h2>
            {onSale.length === 0 ? (
              <p className="text-muted-foreground">{c.noTickets}</p>
            ) : (
              <ul className="flex flex-col gap-3">
                {onSale.map(t => {
                  const left = available(t);
                  return (
                    <li key={t.id} className={`rounded-2xl border p-4 flex justify-between gap-4 ${left === 0 ? "border-border opacity-60" : "border-border"}`}>
                      <div className="flex flex-col gap-1 min-w-0">
                        <span className="font-semibold">{(ar && t.nameAr) || t.name}</span>
                        {((ar && t.descriptionAr) || t.description) && (
                          <span className="text-sm text-muted-foreground">{(ar && t.descriptionAr) || t.description}</span>
                        )}
                        {left === 0 ? (
                          <span className="text-sm text-destructive">{c.soldOut}</span>
                        ) : left <= 20 ? (
                          <span className="text-sm text-primary">{c.left(left)}</span>
                        ) : null}
                      </div>
                      <span className="font-display font-semibold whitespace-nowrap tabular-nums">{priceLabel(Number(t.price))}</span>
                    </li>
                  );
                })}
              </ul>
            )}
            {anyAvailable && (
              <Link href={`/checkout/${event.slug}`} className="h-[52px] rounded-full bg-primary text-primary-foreground font-semibold flex items-center justify-center hover:bg-accent hover:text-primary-foreground transition-colors">
                {c.getTickets}
              </Link>
            )}
            <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="h-12 rounded-full border border-border flex items-center justify-center gap-2 text-[15px] text-foreground hover:border-primary/60 hover:text-foreground">
              <MessageCircle className="w-4 h-4" aria-hidden="true" /> {c.ask}
            </a>
          </aside>
        </div>

        {related.length > 0 && (
          <section className="container pb-8">
            <h2 className="text-[32px] font-bold mb-6">{c.related}</h2>
            <div className="grid grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-6">
              {related.slice(0, 4).map(e => <EventTile key={e.id} event={e} />)}
            </div>
          </section>
        )}
      </main>

      {/* Phone: always-visible buy bar */}
      {anyAvailable && (
        <div className="lg:hidden fixed bottom-0 inset-x-0 z-40 glass border-t border-border">
          <div className="container py-3 flex items-center justify-between gap-4">
            <div className="flex flex-col">
              <span className="text-xs text-muted-foreground">{c.from}</span>
              <span className="font-display font-semibold tabular-nums">{lowest !== undefined ? priceLabel(lowest) : ""}</span>
            </div>
            <Link href={`/checkout/${event.slug}`} className="h-12 px-7 rounded-full bg-primary text-primary-foreground font-semibold flex items-center hover:text-primary-foreground">
              {c.getTickets}
            </Link>
          </div>
        </div>
      )}
      <Footer />
    </div>
  );
}
