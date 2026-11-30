import { Calendar, MapPin, ArrowLeft } from "lucide-react";
import { Link, useParams } from "wouter";
import { Helmet } from "react-helmet-async";
import { trpc } from "@/lib/trpc";
import Navigation from "../components/Navigation";
import Footer from "../components/Footer";
import { useLanguage } from "../contexts/LanguageContext";

export default function EventDetail() {
  const { slug } = useParams<{ slug: string }>();
  const { language } = useLanguage();

  const { data, isLoading, error } = trpc.events.bySlug.useQuery(
    { slug: slug ?? "" },
    { enabled: !!slug }
  );

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#f9fafb]">
        <Navigation />
        <div className="max-w-[800px] mx-auto px-5 py-20 animate-pulse">
          <div className="w-full h-[300px] bg-gray-200 rounded-lg mb-8" />
          <div className="h-8 bg-gray-200 rounded w-3/4 mb-4" />
          <div className="h-4 bg-gray-100 rounded w-1/2 mb-2" />
          <div className="h-4 bg-gray-100 rounded w-2/3 mb-8" />
          <div className="space-y-3">
            <div className="h-4 bg-gray-100 rounded w-full" />
            <div className="h-4 bg-gray-100 rounded w-5/6" />
            <div className="h-4 bg-gray-100 rounded w-full" />
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen bg-[#f9fafb]">
        <Navigation />
        <div className="max-w-[800px] mx-auto px-5 py-20 text-center">
          <h1 className="text-2xl font-bold text-[#111827] mb-4">Event not found</h1>
          <Link href="/events" className="text-[#dc2626] hover:underline">
            ← Back to Events
          </Link>
        </div>
        <Footer />
      </div>
    );
  }

  const event = data.event;
  const tiers = data.tiers;

  const title = language === "ar" && event.titleAr ? event.titleAr : event.title;
  const description = language === "ar" && event.descriptionAr ? event.descriptionAr : event.description;

  function formatDate(date: string | Date): string {
    return new Date(date).toLocaleDateString(language === "ar" ? "ar-OM" : "en-GB", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  return (
    <div className="min-h-screen bg-[#f9fafb]">
      <Helmet>
        <title>{title} — OmanEvents</title>
        <meta name="description" content={description?.slice(0, 160) ?? title} />
      </Helmet>

      <Navigation />

      <main>
        {/* Back link */}
        <div className="max-w-[800px] mx-auto px-5 pt-8">
          <Link href="/events" className="inline-flex items-center gap-2 text-[#6b7280] hover:text-[#dc2626] transition-colors text-sm">
            <ArrowLeft className="w-4 h-4" />
            Back to Events
          </Link>
        </div>

        {/* Event Image */}
        <div className="max-w-[800px] mx-auto px-5 mt-6">
          <img
            src={event.imageUrl ?? "https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?w=800&h=450&fit=crop"}
            alt={title}
            className="w-full rounded-lg shadow-[0_2px_8px_rgba(0,0,0,0.06)]"
            style={{ maxHeight: "400px", objectFit: "cover" }}
          />
        </div>

        {/* Event Details */}
        <div className="max-w-[800px] mx-auto px-5 py-12">
          <h1 className="text-3xl font-bold text-[#111827] mb-6">{title}</h1>

          <div className="space-y-4 mb-8">
            <div className="flex items-center gap-2 text-[#6b7280]">
              <Calendar className="w-5 h-5 text-[#dc2626]" />
              <span>{formatDate(event.date)}</span>
            </div>
            {event.venueName && (
              <div className="flex items-center gap-2 text-[#6b7280]">
                <MapPin className="w-5 h-5 text-[#dc2626]" />
                <span>{event.venueName}{event.city ? `, ${event.city}` : ""}</span>
              </div>
            )}
          </div>

          {description && (
            <div className="prose prose-lg max-w-none text-[#1f2937] leading-relaxed mb-8">
              <p>{description}</p>
            </div>
          )}

          {/* Ticket Tiers */}
          {tiers && tiers.length > 0 && (
            <div className="mt-8">
              <h2 className="text-xl font-bold text-[#111827] mb-4">Tickets</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {tiers.map((tier) => (
                  <div
                    key={tier.id}
                    className="bg-white rounded-lg p-5 shadow-[0_2px_8px_rgba(0,0,0,0.06)] border border-gray-100"
                  >
                    <h3 className="font-semibold text-[#111827] mb-2">{tier.name}</h3>
                    <p className="text-2xl font-bold text-[#dc2626] mb-2">
                      {Number(tier.price) === 0 ? "Free" : `${Number(tier.price).toFixed(3)} OMR`}
                    </p>
                    <p className="text-sm text-[#6b7280]">
                      {Math.max(0, tier.totalInventory - (tier.soldCount ?? 0))} remaining
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* CTA */}
          <div className="mt-8 flex gap-4">
            <a
              href={`/checkout/${event.slug}`}
              className="inline-flex items-center justify-center px-8 py-3 bg-[#dc2626] text-white rounded-md font-semibold hover:bg-[#b91c1c] transition-colors"
            >
              Get Tickets
            </a>
            <a
              href={`https://wa.me/97655228?text=${encodeURIComponent(`Hi! I'd like to know about "${title}"`)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center px-8 py-3 bg-[#25D366] text-white rounded-md font-semibold hover:bg-[#1ebe57] transition-colors"
            >
              WhatsApp Reserve
            </a>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
