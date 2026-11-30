import { trpc } from "@/lib/trpc";
import { MapPin, Users } from "lucide-react";
import { Helmet } from "react-helmet-async";
import { Link } from "wouter";
import Footer from "../components/Footer";
import Navigation from "../components/Navigation";
import WhatsAppButton from "../components/WhatsAppButton";
import { useLanguage } from "../contexts/LanguageContext";

export default function Venues() {
  const { t, language, isRTL } = useLanguage();
  const { data: venues, isLoading } = trpc.venues.list.useQuery();

  return (
    <div dir={isRTL ? "rtl" : "ltr"} className="min-h-screen bg-[#0B0B0F]">
      <Helmet>
        <title>Venues in Oman — Concert Halls, Clubs &amp; Event Spaces</title>
        <meta name="description" content="Explore Oman's best event venues — from rooftop bars in Muscat to beachfront stages. Find upcoming events at each venue on omanevents.live." />
        <meta property="og:title" content="Venues — Oman Events" />
        <link rel="canonical" href="https://omanevents.live/venues" />
      </Helmet>
      <Navigation />
      <div className="pt-20">
        <div className="bg-[#14141C]/50 border-b border-white/5 py-8">
          <div className="container">
            <h1 className="text-3xl font-black text-white mb-1">{t.venues_title}</h1>
            <p className="text-white/50 text-sm">{t.venues_subtitle}</p>
          </div>
        </div>
        <div className="container py-10">
          {isLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div key={i} className="skeleton h-64 rounded-2xl" />
              ))}
            </div>
          ) : venues && venues.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {venues.map((venue) => {
                const name = language === "ar" && venue.nameAr ? venue.nameAr : venue.name;
                return (
                  <Link key={venue.id} href={`/venues/${venue.slug}`} className="block">
                    <div className="event-card group">
                      <div className="aspect-video overflow-hidden">
                        <img
                          src={venue.imageUrl || "https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=600&q=80"}
                          alt={name}
                          className="event-card-img w-full h-full object-cover"
                        />
                      </div>
                      <div className="p-4">
                        <h3 className="font-bold text-white text-lg">{name}</h3>
                        <div className="flex items-center gap-1.5 text-white/50 text-sm mt-1">
                          <MapPin className="w-3.5 h-3.5 text-primary" />
                          {venue.city}
                          {venue.address && <span className="text-white/30">· {venue.address}</span>}
                        </div>
                        {venue.capacity && (
                          <div className="flex items-center gap-1.5 text-white/70 text-xs mt-1">
                            <Users className="w-3 h-3" />
                            {t.venues_capacity}: {venue.capacity.toLocaleString()}
                          </div>
                        )}
                        {venue.amenities && (venue.amenities as string[]).length > 0 && (
                          <div className="flex flex-wrap gap-1 mt-3">
                            {(venue.amenities as string[]).slice(0, 3).map((a) => (
                              <span key={a} className="text-xs px-2 py-0.5 rounded-full bg-white/5 text-white/70 border border-white/10">{a}</span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-20 text-white/70">
              <MapPin className="w-12 h-12 mx-auto mb-3 opacity-30" />
              <p>No venues found</p>
            </div>
          )}
        </div>
      </div>
      <Footer />
      <WhatsAppButton variant="floating" />
    </div>
  );
}
