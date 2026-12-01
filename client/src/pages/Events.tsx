import { useEffect, useState } from "react";
import { Helmet } from "react-helmet-async";
import { useLocation, useSearch } from "wouter";
import { Search, X } from "lucide-react";
import { trpc } from "@/lib/trpc";
import Navigation from "../components/Navigation";
import Footer from "../components/Footer";
import { CATEGORIES, CITIES, EventTile, EventTileSkeleton, type EventLike, useEventText } from "../components/EventTile";
import { useLanguage } from "../contexts/LanguageContext";

type Sort = "soonest" | "popular" | "price_asc" | "price_desc";

const COPY = {
  en: {
    title: "Events in Oman",
    count: (n: number) => (n === 1 ? "1 event" : `${n} events`),
    search: "Search events, venues or cities",
    all: "All",
    city: "City",
    allCities: "All cities",
    sort: "Sort by",
    sorts: { soonest: "Soonest", popular: "Most popular", price_asc: "Price: low to high", price_desc: "Price: high to low" },
    none: "No events match these filters.",
    empty: "No upcoming events yet. Check back soon.",
    clear: "Clear filters",
  },
  ar: {
    title: "الفعاليات في عُمان",
    count: (n: number) => `${n} فعالية`,
    search: "ابحث عن فعالية أو مكان أو مدينة",
    all: "الكل",
    city: "المدينة",
    allCities: "كل المدن",
    sort: "الترتيب",
    sorts: { soonest: "الأقرب موعدًا", popular: "الأكثر رواجًا", price_asc: "السعر: من الأقل", price_desc: "السعر: من الأعلى" },
    none: "لا توجد فعاليات تطابق هذه الخيارات.",
    empty: "لا توجد فعاليات قادمة حاليًا. عُد قريبًا.",
    clear: "مسح الخيارات",
  },
};

const selectCls =
  "h-11 rounded-full border border-border bg-card px-4 text-[15px] text-foreground focus:outline-none focus:border-primary";

export default function Events() {
  const { language, isRTL } = useLanguage();
  const c = COPY[language];
  const tx = useEventText();
  const search = useSearch();
  const [, navigate] = useLocation();

  const params = new URLSearchParams(search);
  const category = params.get("category") ?? "";
  const city = params.get("city") ?? "";
  const sort = (params.get("sort") as Sort) || "soonest";
  const q = params.get("q") ?? "";
  const [text, setText] = useState(q);
  useEffect(() => setText(q), [q]);

  const setParam = (key: string, value: string) => {
    const next = new URLSearchParams(search);
    if (value) next.set(key, value);
    else next.delete(key);
    const qs = next.toString();
    navigate(qs ? `/events?${qs}` : "/events", { replace: true });
  };

  // Debounce typing into the URL (and the query).
  useEffect(() => {
    if (text === q) return;
    const id = setTimeout(() => setParam("q", text.trim()), 300);
    return () => clearTimeout(id);
  }, [text]); // eslint-disable-line react-hooks/exhaustive-deps

  const { data, isLoading } = trpc.events.search.useQuery({
    query: q || undefined,
    category: category || undefined,
    city: city || undefined,
    sort,
    limit: 48,
  });
  const events = (data?.events ?? []) as EventLike[];
  const total = data?.total ?? events.length;
  const filtered = Boolean(category || city || q);

  const chip = (active: boolean) =>
    `h-11 px-5 rounded-full border text-[15px] flex items-center transition-colors ${
      active ? "bg-primary border-primary text-primary-foreground" : "border-border bg-card text-foreground hover:border-primary/60"
    }`;

  return (
    <div dir={isRTL ? "rtl" : "ltr"} className="min-h-screen bg-background">
      <Helmet>
        <title>{category ? `${category} events in Oman` : "Events in Oman"} — Oman Events</title>
        <meta name="description" content="Browse concerts, festivals, nightlife and family events across Oman. Instant QR tickets." />
      </Helmet>
      <Navigation />

      <main className="pt-16">
        <section className="container pt-12 pb-8 flex flex-col gap-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h1 className="text-5xl font-bold tracking-[-0.03em]">{c.title}</h1>
            {!isLoading && <p className="text-muted-foreground">{c.count(total)}</p>}
          </div>

          <label className="relative block max-w-xl">
            <span className="sr-only">{c.search}</span>
            <Search className="absolute top-1/2 -translate-y-1/2 start-4 w-[18px] h-[18px] text-muted-foreground" aria-hidden="true" />
            <input
              type="search"
              value={text}
              onChange={e => setText(e.target.value)}
              placeholder={c.search}
              className="w-full h-[52px] rounded-full border border-border bg-card ps-12 pe-4 text-base text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary"
            />
          </label>

          <div className="flex flex-wrap gap-2.5" role="group" aria-label="Category">
            <button type="button" aria-pressed={!category} onClick={() => setParam("category", "")} className={chip(!category)}>
              {c.all}
            </button>
            {CATEGORIES.map(cat => (
              <button key={cat} type="button" aria-pressed={category === cat} onClick={() => setParam("category", category === cat ? "" : cat)} className={chip(category === cat)}>
                {tx.category(cat)}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-3 items-center">
            <label className="flex items-center gap-2 text-[15px] text-muted-foreground">
              {c.city}
              <select value={city} onChange={e => setParam("city", e.target.value)} className={selectCls}>
                <option value="">{c.allCities}</option>
                {CITIES.map(ct => <option key={ct} value={ct}>{tx.city(ct)}</option>)}
              </select>
            </label>
            <label className="flex items-center gap-2 text-[15px] text-muted-foreground">
              {c.sort}
              <select value={sort} onChange={e => setParam("sort", e.target.value === "soonest" ? "" : e.target.value)} className={selectCls}>
                {(Object.keys(c.sorts) as Sort[]).map(s => <option key={s} value={s}>{c.sorts[s]}</option>)}
              </select>
            </label>
            {filtered && (
              <button type="button" onClick={() => navigate("/events", { replace: true })} className="h-11 px-3 flex items-center gap-1.5 text-[15px] text-primary">
                <X className="w-4 h-4" aria-hidden="true" /> {c.clear}
              </button>
            )}
          </div>
        </section>

        <section className="container pb-8">
          {isLoading ? (
            <div className="grid grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-x-6 gap-y-10" aria-busy="true">
              {[0, 1, 2, 3, 4, 5, 6, 7].map(i => <EventTileSkeleton key={i} />)}
            </div>
          ) : events.length > 0 ? (
            <div className="grid grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-x-6 gap-y-10">
              {events.map(e => <EventTile key={e.id} event={e} />)}
            </div>
          ) : (
            <div className="py-20 flex flex-col items-start gap-4">
              <p className="text-lg text-muted-foreground">{filtered ? c.none : c.empty}</p>
              {filtered && (
                <button type="button" onClick={() => navigate("/events")} className="h-11 px-5 rounded-full border border-border hover:border-primary/60">
                  {c.clear}
                </button>
              )}
            </div>
          )}
        </section>
      </main>
      <Footer />
    </div>
  );
}
