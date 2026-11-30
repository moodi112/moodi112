import { useState, useMemo } from "react";
import { Helmet } from "react-helmet-async";
import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { MapPin } from "lucide-react";
import Navigation from "../components/Navigation";
import Footer from "../components/Footer";
import { useLanguage } from "../contexts/LanguageContext";

export default function Home() {
  const { language } = useLanguage();
  const [searchQuery, setSearchQuery] = useState("");

  // Fetch all upcoming events from the database via tRPC
  const { data: events = [], isLoading } = trpc.events.upcoming.useQuery({ limit: 100 });

  // Client-side search filter (matches prototype behavior)
  const filteredEvents = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (query === "") return events;
    return events.filter((e) =>
      e.title.toLowerCase().includes(query) ||
      (e.venueName ?? "").toLowerCase().includes(query) ||
      (e.city ?? "").toLowerCase().includes(query)
    );
  }, [events, searchQuery]);

  function formatDate(date: string | Date): string {
    return new Date(date).toLocaleDateString(language === "ar" ? "ar-OM" : "en-GB", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  }

  return (
    <div className="min-h-screen bg-[#f9fafb]">
      <Helmet>
        <title>OmanEvents – Discover Events in Oman</title>
        <meta name="description" content="Concerts, exhibitions, sports, and more — updated weekly." />
      </Helmet>

      <Navigation />

      {/* ─── Hero ────────────────────────────────────────────────────────────── */}
      <section className="hero-gradient">
        <div className="max-w-[1200px] mx-auto px-5 py-20 text-center">
          <h1 className="text-4xl sm:text-[2.5rem] font-bold text-white mb-4">
            Discover the best events in Oman
          </h1>
          <p className="text-lg text-white/90 mb-8">
            Concerts, exhibitions, sports, and more — updated weekly
          </p>
          <div className="flex max-w-[500px] mx-auto shadow-[0_4px_12px_rgba(0,0,0,0.15)]">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search events..."
              className="flex-1 px-4 py-3.5 border-none rounded-l-md text-base outline-none bg-white text-[#1f2937]"
            />
            <button
              onClick={() => {
                // search is live, but button ensures the UX matches the prototype
              }}
              className="bg-[#1f2937] text-white border-none px-6 py-3.5 text-base rounded-r-md cursor-pointer hover:bg-[#374151] transition-colors"
            >
              Search
            </button>
          </div>
        </div>
      </section>

      {/* ─── Featured Events ─────────────────────────────────────────────────── */}
      <section className="max-w-[1200px] mx-auto px-5 py-15">
        <h2 className="text-[1.8rem] font-bold text-[#111827] mb-8">Upcoming Events</h2>

        {isLoading ? (
          <div className="grid grid-cols-[repeat(auto-fill,minmax(280px,1fr))] gap-6">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="bg-white rounded-lg overflow-hidden shadow-[0_2px_8px_rgba(0,0,0,0.06)] animate-pulse">
                <div className="w-full h-[180px] bg-gray-200" />
                <div className="p-4">
                  <div className="h-5 bg-gray-200 rounded w-3/4 mb-2" />
                  <div className="h-4 bg-gray-100 rounded w-1/2 mb-1" />
                  <div className="h-4 bg-gray-100 rounded w-2/3" />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-[repeat(auto-fill,minmax(280px,1fr))] gap-6">
            {filteredEvents.map((event) => (
              <Link key={event.id} href={`/events/${event.slug}`} className="block">
                <div className="event-card-card group">
                  <img
                    src={event.imageUrl ?? `https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?w=400&h=250&fit=crop`}
                    alt={event.title}
                    loading="lazy"
                    className="w-full h-[180px] object-cover block"
                  />
                  <div className="p-4">
                    <h3 className="text-[1.2rem] font-semibold mb-2 text-[#111827] group-hover:text-[#dc2626] transition-colors">
                      {language === "ar" && event.titleAr ? event.titleAr : event.title}
                    </h3>
                    <p className="text-sm text-[#6b7280] mb-1">{formatDate(event.date)}</p>
                    <p className="text-sm text-[#6b7280] flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 shrink-0" />
                      {event.venueName}{event.city ? `, ${event.city}` : ""}
                    </p>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}

        {!isLoading && filteredEvents.length === 0 && (
          <div className="text-center py-16 text-[#6b7280]">
            <p className="text-lg">No events found</p>
            <p className="text-sm mt-2">Try a different search term</p>
          </div>
        )}
      </section>

      <Footer />
    </div>
  );
}
