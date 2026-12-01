/**
 * EventDetailSkeleton — full-page loading skeleton for the EventDetail page.
 * Mirrors the exact layout of EventDetail.tsx so the page "snaps in" without
 * any layout shift once the real content loads.
 *
 * Used as the <Suspense> fallback for the lazy-loaded EventDetail route in App.tsx.
 */
export default function EventDetailSkeleton() {
  return (
    <div className="min-h-screen bg-background">
      {/* Navigation placeholder */}
      <div className="h-16 bg-background/80 border-b border-white/5" />

      {/* Hero image skeleton */}
      <div className="relative h-[50vh] sm:h-[60vh] overflow-hidden bg-white/5 animate-pulse">
        {/* Back button ghost */}
        <div className="absolute top-20 left-4 sm:left-8">
          <div className="h-8 w-20 rounded-xl bg-white/10" />
        </div>
        {/* Category chip ghost */}
        <div className="absolute top-20 right-4 sm:right-8">
          <div className="h-6 w-24 rounded-full bg-white/10" />
        </div>
        {/* Gradient overlay to match real hero */}
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/30 to-transparent" />
      </div>

      <div className="container pb-32">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 -mt-16 relative z-10">

          {/* ── Main content column ── */}
          <div className="lg:col-span-2 space-y-8">

            {/* Title block */}
            <div className="space-y-3 animate-pulse">
              <div className="h-4 w-24 rounded bg-white/10" />
              <div className="h-10 w-3/4 rounded-lg bg-white/10" />
              <div className="h-10 w-1/2 rounded-lg bg-white/10" />
              <div className="flex gap-4 mt-2">
                <div className="h-4 w-32 rounded bg-white/10" />
                <div className="h-4 w-24 rounded bg-white/10" />
              </div>
              <div className="h-4 w-40 rounded bg-white/10" />
            </div>

            {/* Action buttons row */}
            <div className="flex gap-3 animate-pulse">
              <div className="h-10 w-28 rounded-xl bg-white/10" />
              <div className="h-10 w-28 rounded-xl bg-white/10" />
              <div className="h-10 w-10 rounded-xl bg-white/10" />
            </div>

            {/* Gallery skeleton */}
            <div className="space-y-3 animate-pulse">
              <div className="h-5 w-20 rounded bg-white/10" />
              <div className="aspect-video w-full rounded-2xl bg-white/10" />
              <div className="flex gap-2">
                {[...Array(5)].map((_, i) => (
                  <div key={i} className="shrink-0 w-16 h-16 rounded-xl bg-white/10" />
                ))}
              </div>
            </div>

            {/* About section skeleton */}
            <div className="space-y-3 animate-pulse">
              <div className="h-5 w-16 rounded bg-white/10" />
              <div className="space-y-2">
                <div className="h-4 w-full rounded bg-white/10" />
                <div className="h-4 w-full rounded bg-white/10" />
                <div className="h-4 w-5/6 rounded bg-white/10" />
                <div className="h-4 w-4/6 rounded bg-white/10" />
              </div>
            </div>

            {/* Artist lineup skeleton */}
            <div className="space-y-3 animate-pulse">
              <div className="h-5 w-28 rounded bg-white/10" />
              <div className="flex flex-wrap gap-2">
                {[...Array(4)].map((_, i) => (
                  <div key={i} className="h-8 w-24 rounded-full bg-white/10" />
                ))}
              </div>
            </div>

            {/* What to expect skeleton */}
            <div className="space-y-3 animate-pulse">
              <div className="h-5 w-36 rounded bg-white/10" />
              <div className="grid grid-cols-2 gap-3">
                {[...Array(4)].map((_, i) => (
                  <div key={i} className="h-16 rounded-xl bg-white/10" />
                ))}
              </div>
            </div>

            {/* Map skeleton */}
            <div className="space-y-3 animate-pulse">
              <div className="h-5 w-20 rounded bg-white/10" />
              <div className="h-64 w-full rounded-2xl bg-white/10" />
            </div>

            {/* FAQ skeleton */}
            <div className="space-y-3 animate-pulse">
              <div className="h-5 w-12 rounded bg-white/10" />
              {[...Array(3)].map((_, i) => (
                <div key={i} className="h-14 w-full rounded-xl bg-white/10" />
              ))}
            </div>
          </div>

          {/* ── Sidebar / ticket panel column ── */}
          <div className="lg:col-span-1">
            <div className="sticky top-24 space-y-4 animate-pulse">
              {/* Price card */}
              <div className="rounded-2xl border border-white/10 bg-white/5 p-5 space-y-4">
                <div className="h-6 w-32 rounded bg-white/10" />
                <div className="h-4 w-24 rounded bg-white/10" />
                {/* Tier rows */}
                {[...Array(3)].map((_, i) => (
                  <div key={i} className="flex items-center justify-between py-3 border-t border-white/10">
                    <div className="space-y-1">
                      <div className="h-4 w-20 rounded bg-white/10" />
                      <div className="h-3 w-14 rounded bg-white/10" />
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="h-8 w-8 rounded-full bg-white/10" />
                      <div className="h-5 w-5 rounded bg-white/10" />
                      <div className="h-8 w-8 rounded-full bg-white/10" />
                    </div>
                  </div>
                ))}
                <div className="h-12 w-full rounded-xl bg-white/10 mt-2" />
              </div>

              {/* Organizer card */}
              <div className="rounded-2xl border border-white/10 bg-white/5 p-5 space-y-3 animate-pulse">
                <div className="h-4 w-20 rounded bg-white/10" />
                <div className="h-5 w-36 rounded bg-white/10" />
              </div>

              {/* Share card */}
              <div className="rounded-2xl border border-white/10 bg-white/5 p-5 space-y-3 animate-pulse">
                <div className="h-4 w-24 rounded bg-white/10" />
                <div className="flex gap-2">
                  {[...Array(4)].map((_, i) => (
                    <div key={i} className="h-9 w-9 rounded-full bg-white/10" />
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Similar events row skeleton */}
        <div className="mt-16 space-y-4 animate-pulse">
          <div className="h-6 w-40 rounded bg-white/10" />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="rounded-2xl bg-white/5 overflow-hidden">
                <div className="aspect-[16/9] bg-white/10" />
                <div className="p-4 space-y-2">
                  <div className="h-4 w-3/4 rounded bg-white/10" />
                  <div className="h-3 w-1/2 rounded bg-white/10" />
                  <div className="h-3 w-1/3 rounded bg-white/10" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
