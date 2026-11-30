import { trpc } from "@/lib/trpc";
import { ArrowLeft, ExternalLink, MapPin, Users } from "lucide-react";
import { Helmet } from "react-helmet-async";
import { Link, useParams } from "wouter";
import EventCard from "../components/EventCard";
import Footer from "../components/Footer";
import Navigation from "../components/Navigation";
import WhatsAppButton from "../components/WhatsAppButton";
import { useLanguage } from "../contexts/LanguageContext";

export default function VenueDetail() {
  const { slug } = useParams<{ slug: string }>();
  const { t, language, isRTL } = useLanguage();
  const { data, isLoading } = trpc.venues.bySlug.useQuery({ slug: slug! });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#0B0B0F]">
        <Navigation />
        <div className="container pt-24 pb-16">
          <div className="skeleton h-72 rounded-2xl mb-8" />
          <div className="skeleton h-8 w-1/2 mb-4" />
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen bg-[#0B0B0F] flex items-center justify-center">
        <Navigation />
        <div className="text-center">
          <p className="text-white/50 mb-4">{t.common_error}</p>
          <Link href="/venues" className="text-primary hover:underline">{t.common_back}</Link>
        </div>
      </div>
    );
  }

  const { venue, upcomingEvents } = data;
  const name = language === "ar" && venue.nameAr ? venue.nameAr : venue.name;
  const description = language === "ar" && venue.descriptionAr ? venue.descriptionAr : venue.description;

  return (
    <div dir={isRTL ? "rtl" : "ltr"} className="min-h-screen bg-[#0B0B0F]">
      <Helmet>
        <title>{name} — Venue in {venue.city ?? "Oman"}</title>
        {description && <meta name="description" content={description.slice(0, 160)} />}
        <meta property="og:title" content={`${name} — Oman Events`} />
        {venue.imageUrl && <meta property="og:image" content={venue.imageUrl} />}
        <link rel="canonical" href={`https://omanevents.live/venues/${venue.slug}`} />
      </Helmet>
      <Navigation />
      <div className="relative h-72 overflow-hidden">
        <img
          src={venue.imageUrl || "https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=1200&q=80"}
          alt={name}
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0B0B0F] via-[#0B0B0F]/40 to-transparent" />
        <div className="absolute top-20 left-4 sm:left-8">
          <Link href="/venues" className="flex items-center gap-2 glass px-3 py-2 rounded-xl text-sm text-white/80 hover:text-white">
            <ArrowLeft className="w-4 h-4" />
            {t.common_back}
          </Link>
        </div>
      </div>

      <div className="container pb-16 -mt-8 relative z-10">
        {/* Venue header card with Omani flag stripe */}
        <div className="bg-[#14141C]/80 rounded-2xl p-6 mb-6 border border-white/5 flag-stripe">
          <h1 className="text-3xl font-black text-white mb-3">{name}</h1>
          <div className="flex flex-wrap gap-4 text-sm text-white/50">
            <span className="flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-primary" />
              {venue.city}{venue.address && ` · ${venue.address}`}
            </span>
            {venue.capacity && (
              <span className="flex items-center gap-1.5">
                <Users className="w-4 h-4 text-primary" />
                {t.venues_capacity}: {venue.capacity.toLocaleString()}
              </span>
            )}
          </div>
        </div>

        {description && <p className="text-white/70 mb-6 leading-relaxed">{description}</p>}

        {venue.amenities && (venue.amenities as string[]).length > 0 && (
          <div className="mb-8">
            <h2 className="font-bold text-white mb-3">{t.venues_amenities}</h2>
            <div className="flex flex-wrap gap-2">
              {(venue.amenities as string[]).map((a) => (
                <span key={a} className="px-3 py-1.5 rounded-xl bg-white/5 border border-white/10 text-white/60 text-sm">{a}</span>
              ))}
            </div>
          </div>
        )}

        {venue.lat && venue.lng && (
          <a
            href={`https://maps.google.com/?q=${venue.lat},${venue.lng}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-primary/30 text-primary text-sm hover:bg-primary/5 transition-all mb-8"
          >
            <ExternalLink className="w-4 h-4" />
            {t.venues_view_map}
          </a>
        )}

        <h2 className="text-xl font-bold text-white mb-5">{t.venues_upcoming}</h2>
        {upcomingEvents && upcomingEvents.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {upcomingEvents.map((ev) => <EventCard key={ev.id} event={ev} />)}
          </div>
        ) : (
          <p className="text-white/70 text-sm">{t.venues_no_events}</p>
        )}
      </div>
      <Footer />
      <WhatsAppButton variant="floating" />
    </div>
  );
}
