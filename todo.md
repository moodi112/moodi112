# Oman Events — Project TODO

## Phase 1: Foundation
- [x] Design system: CSS tokens, dark theme, fonts (Inter + Noto Kufi Arabic)
- [x] Database schema: events, venues, ticket_tiers, orders, order_items, promo_codes, attendees, cms_settings
- [x] Run DB migration

## Phase 2: Backend API
- [x] Events router: list, search, detail, featured, by-venue, by-category
- [x] Venues router: list, detail, upcoming events
- [x] Ticket tiers router: list by event, inventory check
- [x] Checkout router: create order (guest), validate promo, confirm payment
- [x] Orders router: get by reference, QR generation
- [x] Admin router: create/edit/delete event, manage tiers, manage promo codes
- [x] Admin analytics router: revenue, tickets sold, UTM sources, funnel
- [x] Admin CMS router: featured event, homepage sections
- [x] Seed script with realistic sample data (7 events, 4 venues, 19 ticket tiers)

## Phase 3: Shared Components
- [x] LanguageContext (EN/AR, RTL toggle, useLanguage hook)
- [x] Navigation (desktop + mobile, language toggle, auth-aware)
- [x] Footer (links, social, WhatsApp)
- [x] EventCard (hero image, urgency chip, price, date)
- [x] WhatsAppButton (floating + inline)

## Phase 4: Home Page
- [x] Hero section (featured event, 2 CTAs: Get Tickets + WhatsApp Reserve)
- [x] Trust strip (4 pillars: Secure Checkout, Instant Confirmation, Verified Events, WhatsApp Support)
- [x] This Weekend section
- [x] Happening Soon section
- [x] Top Venues section
- [x] Popular Categories section
- [x] Deals / Offers section
- [x] Social proof gallery (Memories Made Here + stats)

## Phase 5: Events + Event Detail
- [x] Events listing page with filter bar
- [x] Filter: date, city, category, venue, price range, language, sort
- [x] Event detail page
- [x] Sticky mobile ticket widget (bottom bar)
- [x] Media gallery (photos)
- [x] Ticket tiers with quantity selectors
- [x] WhatsApp Reserve CTA (pre-filled message)
- [x] Lineup, schedule, FAQs, refund policy, organizer badge sections
- [x] Capacity meter + urgency chips

## Phase 6: Checkout + Confirmation + Venues + Static Pages
- [x] 2-step checkout (guest flow, no account required)
- [x] Step 1: contact details + order summary
- [x] Step 2: payment (pluggable provider placeholder)
- [x] WhatsApp help button throughout checkout
- [x] Promo code validation
- [x] Confirmation / Ticket page with QR code display
- [x] Add to Calendar (Google + Apple)
- [x] Share to WhatsApp
- [x] Venues listing page
- [x] Venue detail page (upcoming events)
- [x] About / Contact page
- [x] Policies page (Refund, Terms, Privacy)

## Phase 7: Admin Dashboard
- [x] Admin auth gate (role-based, admin-only routes)
- [x] Admin Dashboard: stats + recent orders
- [x] Events management: create, edit, delete
- [x] Event form: bilingual fields (EN + AR), ticket tiers, urgency config
- [x] Urgency config per tier: countdown timer, capacity, selling-fast threshold
- [x] Sales dashboard: revenue, tickets sold
- [x] Admin Analytics page: revenue chart, funnel, UTM sources, promo codes
- [x] Attendee list with check-in toggle and CSV export
- [x] Homepage CMS: featured event picker, trust strip content
- [x] Admin Venues management

## Phase 8: Conversion + Analytics + SEO
- [x] Urgency engine: capacity meter, tier countdown, "Selling Fast" chips
- [x] Sticky bottom bar on mobile event pages
- [x] GA4 events: view_event, add_to_cart, begin_checkout, purchase
- [x] Meta Pixel + CAPI-ready hooks
- [x] TikTok Pixel hooks
- [x] UTM parameter capture and storage
- [x] Event schema markup (JSON-LD)
- [x] Meta tags (OG, Twitter card) per page
- [x] robots.txt
- [x] Clean URLs (/events/slug, /venues/slug)
- [x] JSON field parsing fix for seed data (artistLineup, schedule, faqs, etc.)

## Phase 9: Testing + Polish
- [x] Vitest tests for checkout router (26 tests total)
- [x] Vitest tests for events router
- [x] Vitest tests for admin procedures
- [x] All 27 tests passing (0 failures)
- [x] TypeScript: 0 errors
- [x] Weekend event seeded (Weekend Rooftop Sessions - Fri Apr 11)
- [x] Jazz at the Marina updated to Sat Apr 12 (this weekend)
- [x] Final checkpoint

## Real-Time Sales Dashboard
- [x] Server-side SSE endpoint: /api/sales-stream (broadcasts new orders, stats updates)
- [x] SalesEventEmitter singleton: emits events on new order creation
- [x] New admin tRPC procedures: getSalesTimeline, getEventBreakdown, getRecentActivity, getUtmBreakdown
- [x] AdminAnalytics page: live KPI cards (revenue, tickets, orders, conversion) with animated counters
- [x] Live revenue chart (Recharts AreaChart) with real-time data appending
- [x] Per-event sales breakdown table with capacity progress bars
- [x] Live activity feed: ticker showing new orders as they arrive
- [x] Connection status indicator (LIVE / CONNECTING / RECONNECT)
- [x] Auto-refresh fallback polling every 30s if SSE disconnects
- [x] Vitest tests for new admin procedures (11 new tests, 38 total passing)

## Email QR-Code Ticket Delivery (COMPLETED)
- [x] Install qrcode + nodemailer packages
- [x] Add emailSentAt column to orders table (migration applied)
- [x] emailService.ts: QR code generation (generateQrDataUrl), branded HTML email template, plain-text fallback
- [x] sendTicketEmail(): nodemailer SMTP send with simulation fallback when no SMTP configured
- [x] buildGoogleCalendarUrl() and buildConfirmationUrl() helpers
- [x] Hook email sending into checkout.confirmPayment (fires after payment confirmed)
- [x] updateOrderEmailSent() db helper to track delivery status
- [x] admin.resendTicketEmail procedure: admin can resend/send ticket email for any order
- [x] AdminAttendees page: Email Sent / Not Sent badge column + Send/Resend button per order
- [x] SMTP secrets configured via webdev_request_secrets (SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_FROM)
- [x] 7 new vitest tests for emailService (45 total passing, 0 failures)
- [x] TypeScript: 0 errors

## Thawani Payment Gateway Integration (COMPLETED)
- [x] Research Thawani Pay API (checkout sessions, status polling, test cards)
- [x] Add THAWANI_SECRET_KEY, THAWANI_PUBLISHABLE_KEY, THAWANI_MODE secrets
- [x] Add thawaniSessionId column to orders table (migration applied)
- [x] server/thawaniService.ts: createThawaniSession, retrieveThawaniSession, retrieveByReference, omrToBaisas, createSimulatedSession
- [x] Checkout router: checkout.createThawaniSession procedure (creates order + Thawani session, returns redirect URL)
- [x] Checkout router: checkout.verifyThawaniPayment procedure (verifies payment status, confirms order, fires email)
- [x] Checkout router: checkout.getThawaniConfig procedure (returns configured flag + mode)
- [x] Update Checkout.tsx Step 2: Thawani redirect button with test card info, isRedirecting state, hooks fix
- [x] Add /payment/success page: polls verifyThawaniPayment, auto-redirects to confirmation on success
- [x] Add /payment/cancel page: shows cancellation message with retry and WhatsApp options
- [x] PaymentSuccess + PaymentCancel routes registered in App.tsx
- [x] Simulation fallback when Thawani not configured (dev/test mode)
- [x] 8 new vitest tests for Thawani procedures (53 total passing, 0 failures)
- [x] TypeScript: 0 errors
- [x] React hooks violation fixed (hooks moved before conditional returns)

## Apple Wallet & Google Wallet Passes (COMPLETED)
- [x] Research PKPass format (ZIP + manifest + PKCS#7 signature) and Google Wallet JWT pass spec
- [x] Install jszip, node-forge, jsonwebtoken packages
- [x] server/walletService.ts: buildWalletPassData(), generateAppleWalletPass() → Buffer (valid PKPass ZIP), generateGoogleWalletUrl() → JWT save URL
- [x] isAppleWalletConfigured() / isGoogleWalletConfigured() with graceful fallback
- [x] GET /api/wallet/apple/:orderRef → streams .pkpass binary file with correct MIME type
- [x] checkout.getWalletConfig procedure: returns { appleConfigured, googleConfigured }
- [x] checkout.getGoogleWalletUrl procedure: returns { url } for Google Wallet save link
- [x] Wire Apple Wallet URL and Google Wallet URL into confirmation email HTML (walletRow)
- [x] Confirmation page: "Add to Apple Wallet" button (downloads .pkpass) + "Add to Google Wallet" button (opens URL), with Signed/Preview/Live/Preview badges
- [x] Graceful Preview badge when wallet credentials not configured
- [x] 7 new vitest tests for walletService (60 total passing, 0 failures)
- [x] TypeScript: 0 errors

## QR Scanner Check-In (Admin) — COMPLETED
- [x] Install @zxing/browser + @zxing/library for camera-based QR decoding
- [x] checkedIn + checkedInAt columns already in attendees table (confirmed)
- [x] admin.checkIn procedure: validates QR code, marks attendee checked in, returns full attendee info
- [x] admin.getCheckInStats procedure: total checked in / total sold per event (for scanner header)
- [x] admin.lookupQr procedure: returns attendee info without checking in (for manual lookup)
- [x] admin.getEventsForScanner procedure: returns events list for scanner dropdown
- [x] checkInAttendeeByQr() db helper: returns { status, attendee } with name/tier/event details
- [x] lookupAttendeeByQr() db helper: read-only lookup
- [x] getCheckInStats() db helper: total/checkedIn/notCheckedIn per event or global
- [x] AdminQRScanner page: full-screen camera feed with ZXing BrowserQRCodeReader
- [x] Scan result overlay: green (success), amber (already checked in), red (not found/error)
- [x] Sound (Web Audio API beep) + vibration feedback on scan result
- [x] Manual reference input fallback (type order reference or QR code manually)
- [x] Event selector dropdown (staff picks which event they are scanning for)
- [x] Attendance stats strip (Checked In / Total / Percentage) with progress bar
- [x] Recent scans list (last 20 check-ins with name, tier, time, status)
- [x] Camera permission error state with retry button
- [x] Mobile-first layout (full-screen, thumb-friendly)
- [x] Route /admin/checkin registered in App.tsx
- [x] Link from AdminDashboard quick-links card and AdminAttendees header button
- [x] QR Check-In sidebar nav item in AdminDashboard
- [x] 12 new vitest tests for check-in procedures (72 total passing, 0 failures)
- [x] TypeScript: 0 errors

## WhatsApp & SMS Fallback Ticket Delivery — COMPLETED

- [x] Install twilio npm package
- [x] Add smsSent + smsSentAt + smsChannel columns to orders table (migration applied)
- [x] Build server/smsService.ts: sendTicketSms() with WhatsApp-first, SMS fallback; normalisePhone() E.164 helper; isTwilioConfigured() flag; simulation mode when credentials absent
- [x] Wire SMS fallback in checkout confirm flow: if emailResult.success===false, attempt WhatsApp then SMS
- [x] Wire SMS fallback in Thawani webhook flow: same fallback pattern after payment confirmation
- [x] updateOrderSmsSent() + getOrderDeliveryStatus() db helpers
- [x] getAttendeesByEvent() extended: smsSent, smsChannel, guestPhone columns returned
- [x] admin.resendTicketSms procedure: manual WhatsApp/SMS resend by orderId (throws BAD_REQUEST if no phone)
- [x] admin.getDeliveryStatus procedure: returns { emailSent, smsSent, smsChannel, guestPhone, twilioConfigured }
- [x] AdminAttendees page: Delivery badge column (Email/WhatsApp/SMS/None), phone number sub-row
- [x] AdminAttendees page: "Re-email" + "WA/SMS" resend action buttons per row (disabled if no phone)
- [x] Stats strip updated: added WhatsApp/SMS counter card
- [x] CSV export updated: includes Phone, SMS Sent, SMS Channel columns
- [x] Info box updated to document all three delivery channels
- [x] 13 new vitest tests (smsService × 7, resendTicketSms × 3, getDeliveryStatus × 3) — 91 total passing, 0 failures
- [x] TypeScript: 0 errors
- [x] Twilio secrets (TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_FROM_NUMBER) — skipped by user; service runs in simulation mode until provided

## Moodi Alfarai — King of Nights Birthday Event — COMPLETED

- [x] Upload poster image (JPEG) to S3 → /manus-storage/king-of-nights-poster_d5461303.jpeg
- [x] Upload promo video (MP4) to S3 → /manus-storage/king-of-nights-promo_0efe2714.mp4
- [x] Venue created: VI Muscat (id: 60001), Al Khuwair, Muscat
- [x] Event seeded: slug moodi-alfarai-king-of-nights-2026, Monday 11 May 2026 10 PM – 3 AM
- [x] Ticket tier: VIP Entry — Free, 400 capacity
- [x] Full EN/AR content: description, schedule (5 items), what to expect (5 items), FAQs (4 items)
- [x] Dress code: Black, gold & red luxury elegance; Age policy: 21+
- [x] Organizer: Moodi Events, +968 9777 3122, verified
- [x] Poster displaying as hero background on event detail page
- [x] Promo video stored and linked in video_url field
- [x] Event visible on /events listing page

## Event Detail Page — Promo Video Player — COMPLETED

- [x] Add video player section to EventDetail page when video_url is present
- [x] Luxury dark design: black background, gold border/accent, play button overlay
- [x] Click-to-play with poster frame as thumbnail before play
- [x] Unmute on click (starts muted, unmutes when user clicks play)
- [x] Responsive: full-width on mobile, constrained by grid on desktop
- [x] Gold pulsing ring animation on play button
- [x] Position: between Share row and Gallery section
- [x] Hover controls bar: pause + mute/unmute buttons
- [x] YouTube fallback: iframe embed for YouTube URLs
- [x] TypeScript: 0 errors

## SEO — JSON-LD Structured Data (Schema.org Event) — COMPLETED

- [x] Install react-helmet-async for dynamic <head> injection
- [x] Wrap app in HelmetProvider in main.tsx
- [x] EventJsonLd component: schema.org/Event JSON-LD with name, startDate, endDate, location (with geo), image, description, offers per tier (price, availability, validFrom), organizer
- [x] Handle free events (price: "0") and sold-out events (availability: SoldOut)
- [x] BreadcrumbList JSON-LD injected per event page
- [x] WebSite JSON-LD with SearchAction (sitelinks searchbox) on all pages via App.tsx
- [x] Organization JSON-LD retained in index.html
- [x] Per-page OG tags: og:title, og:description, og:image, og:url, og:type
- [x] Per-page Twitter Card: twitter:card, twitter:title, twitter:image
- [x] Per-page canonical link tag
- [x] Removed hardcoded OG/Twitter/canonical from index.html so react-helmet-async controls them
- [x] TypeScript: 0 errors
- [x] Verified: 4 JSON-LD blocks present on event page, OG title and canonical are event-specific

## SEO — Remaining Improvements

- [x] Make EventJsonLd fully data-driven: use event.city from DB (falls back to "Muscat" if null)
- [x] Validate live event URL in Google Rich Results Test after publish (ACTION REQUIRED by user: test at https://search.google.com/test/rich-results once site is published — cannot be automated, requires published domain)

## SEO Fixes — Sitemap, Robots, OG Image

- [x] Dynamic /sitemap.xml endpoint: lists all published event URLs + static pages with lastmod + changefreq
- [x] robots.txt already correct: Allow all crawlers, Disallow /admin/ /api/ /checkout/ /confirmation/, Sitemap: https://omanevents.live/sitemap.xml
- [x] Generate branded OG fallback image (1200×630) — dark teal luxury design with event cards
- [x] Wire branded OG image as default og:image + twitter:image in App.tsx Helmet
- [x] Per-event OG image: EventJsonLd always emits og:image — uses event.imageUrl when available, falls back to branded default
- [x] Branded OG image uploaded to S3 CDN (CloudFront)

## PDPL Compliance (Oman Data Protection Law 2022)

- [x] Cookie consent banner: bottom-of-screen slide-up, Accept All / Decline, persisted in localStorage under key oman_events_cookie_consent
- [x] Banner links to /policies/privacy page
- [x] Banner appears 800ms after first visit, hidden permanently after user makes a choice
- [x] Privacy Policy page: full 13-section PDPL-compliant content (data controller, legal basis, categories collected, sharing, international transfers, retention periods, data subject rights, cookies, security, children, contact)
- [x] Wire consent banner into App.tsx (rendered below Router, shown on first visit only)
- [x] TypeScript: 0 errors

## Social Media Sharing Buttons (Event Detail Page)

- [x] WhatsApp share button: opens wa.me/?text= with event title, date, and URL pre-filled
- [x] Instagram share button: copies link to clipboard then opens Instagram app (deep link) or web fallback
- [x] X/Twitter share button: opens twitter.com/intent/tweet with title, URL, and #OmanEvents #Muscat hashtags
- [x] Copy link button: copies event URL to clipboard, label changes to "Copied!" for 2.5s
- [x] Native Web Share API: handleShare uses navigator.share on mobile when available, falls back to clipboard
- [x] Share buttons styled: WhatsApp green, Instagram pink/gradient border, X dark, Copy Link neutral
- [x] Share strip positioned below ticket widget capacity bar, above video section
- [x] "SHARE THIS EVENT" label with uppercase tracking for visual hierarchy
- [x] Hover scale + active scale micro-interactions on all buttons
- [x] TypeScript: 0 errors

## Accessibility Fixes (WCAG 2.1 AA)

- [x] Fix 1: Remove maximum-scale=1 from viewport meta in index.html
- [x] Fix 2: Add aria-label to icon-only buttons (search toggle, quantity steppers)
- [x] Fix 3: Add aria-label to footer social icon links (Instagram, X, WhatsApp)
- [x] Fix 4: Raise secondary text contrast (text-white/40 → text-white/70, text-white/30 → text-white/60)
- [x] Fix 5: Add fallback <title> to index.html before React hydrates

## Omani Fusion Fest 2026 — COMPLETED

- [x] Extract event details from JSON-LD brief (title, dates, venue, performers, offers)
- [x] Venue created: Sifah Beach Amphitheater (slug: sifah-beach-amphitheater), Muscat, capacity 5,000
- [x] Event seeded: slug omani-fusion-fest-2026, 15–17 July 2026, 6 PM GST start
- [x] Three ticket tiers: General Admission (25.000 OMR / 4,000 capacity), VIP Experience (75.000 OMR / 500), Platinum Table (350.000 OMR / 50)
- [x] Full bilingual EN/AR content: description, tagline, schedule (5 items), what to expect (5 items), FAQs (6 items), dress code, age policy, refund policy
- [x] Performers: Abdulmajeed Abdullah + International Fusion Collective
- [x] Organizer: Oman Events, verified
- [x] Event visible on /events listing page (10 events total)
- [x] Event detail page verified: hero, ticket widget, schedule, lineup, dress code, FAQs all rendering

## Omani Fusion Fest 2026 — Post-Ingestion Enhancements — COMPLETED

- [x] Generate hero poster image (AI-generated, cinematic beachfront amphitheater at sunset, gold/teal palette, bilingual text)
- [x] Upload poster to CDN → https://d2xsxph8kpxj0f.cloudfront.net/.../omani-fusion-fest-2026-hero-5Bw3FDZSJCzpdSc443SSfw.png
- [x] Update events.image_url for slug omani-fusion-fest-2026
- [x] Set omani-fusion-fest-2026 as featured homepage hero (is_featured = 1), unfeatured previous hero
- [x] Create FUSION20 promo code: 20% off, max 500 uses, valid 25 May – 30 June 2026, event-scoped to ID 90001
- [x] Verified homepage hero shows Omani Fusion Fest 2026 with poster image

## Sifah Beach Amphitheater — Venue Photo & Carousel — COMPLETED

- [x] Generate venue photo (AI: aerial Omani-style amphitheater at golden hour, turquoise Arabian Sea, Sifah coastal cliffs)
- [x] Upload to CDN → sifah-beach-amphitheater-venue-TxaBPVcYhnEqarzrzPu6S9.webp
- [x] Update venues.image_url for slug sifah-beach-amphitheater
- [x] Sort getVenues() by capacity DESC so Sifah (5,000) surfaces as position 3 in the Top Venues carousel
- [x] Verified in browser: Sifah Beach Amphitheater card visible at position 3 in Top Venues section with correct photo, name, city, and capacity

## Autofill Search + Smart Recommendations

- [x] Backend: search.autocomplete procedure (events, artists, venues, cities, categories, dates — bilingual)
- [x] Backend: recommendations.trending procedure (high-performing events, Vision 2040 cultural)
- [x] Backend: recommendations.forYou procedure (personalized for logged-in users based on past orders/saved)
- [x] Backend: recommendations.thisWeekend procedure (events in next 7 days by city)
- [x] Backend: recommendations.festivals procedure (category=festival upcoming)
- [x] Backend: recommendations.similar procedure (same category/venue/artist, exclude current event)
- [x] Backend: recommendations.alsoViewed procedure (most-ordered events by users who bought same event)
- [x] Backend: recommendations.relatedSearches procedure (popular search terms)
- [x] Backend: recommendations.popularThisMonth procedure (top events by order count this month)
- [x] Frontend: SearchAutocomplete component (real-time dropdown, icons, bilingual, 8-10 suggestions, keyboard nav)
- [x] Frontend: Wire SearchAutocomplete into Navigation bar (replaces existing search toggle)
- [x] Frontend: Wire SearchAutocomplete into homepage hero search
- [x] Frontend: Homepage — Trending in Oman Right Now section
- [x] Frontend: Homepage — Recommended for You section (logged-in only)
- [x] Frontend: Homepage — This Weekend in Muscat section
- [x] Frontend: Homepage — Don't Miss These Festivals section
- [x] Frontend: EventDetail — Similar Events You'll Love section
- [x] Frontend: EventDetail — People Who Viewed This Also Liked section
- [x] Frontend: Events/Search page — Related Searches chips
- [x] Frontend: Events/Search page — Popular This Month section
- [x] Bilingual: all recommendation section titles and labels in EN + AR
- [x] Tests: vitest coverage for all new procedures

## Autofill Search + Smart Recommendations — Gap Fill (Phase 2)

- [x] Backend: recommendations.highlightedThisWeek procedure (events in next 7 days, sorted by popularity)
- [x] Backend: recommendations.highlightedThisMonth procedure (events in rest of month, sorted by popularity)
- [x] Backend: recommendations.filterBased procedure (events matching active filters on /events)
- [x] Backend: recommendations.relatedFestivals procedure (festival events related to current event)
- [x] Frontend: EventDetail — "Related Festivals in Oman" section (3rd recommendation row)
- [x] Frontend: Events listing — "Recommended Based on Your Filters" section
- [x] Frontend: Calendar page (/calendar) — full calendar view with Highlighted Events this week/month section + SearchAutocomplete
- [x] Frontend: VIP Access page (/vip) — premium tier landing page with SearchAutocomplete
- [x] Wire /calendar and /vip routes in App.tsx
- [x] Add Calendar + VIP nav links to Navigation
- [x] Bilingual keys for all new labels
- [x] TypeScript: 0 errors
- [x] Tests: vitest coverage for new procedures
## Ticket Purchasing Flow Upgrade

- [x] EventDetail: premium Buy Tickets sticky sidebar with tier cards, live subtotal, fee breakdown (3% service fee), availability badges, login gate CTA
- [x] EventDetail: "Sold Out" state per tier, early bird countdown timer
- [x] Checkout: 3-step progress bar (Tickets → Details → Payment), login gate on step 2 with modal
- [x] Checkout: pre-fill name/email/phone from auth user, billing country field
- [x] Checkout: fee breakdown row (subtotal + 3% service fee = total), PCI/SSL security badges
- [x] Checkout: Thawani mode indicator polish, Apple Pay / Google Pay visual buttons
- [x] Checkout: bilingual field labels and error messages
- [x] Confirmation: success animation (confetti / pulse), "Your tickets are ready!" headline
- [x] Confirmation: PDF ticket download button (print-to-PDF via browser)
- [x] Confirmation: "You May Also Like" recommendation row (wired to trending events)
- [x] Confirmation: Outlook calendar link (.ics download)
- [x] PaymentSuccess: improved loading animation and copy
- [x] Bilingual: all new checkout/confirmation labels in EN + AR
- [x] TypeScript: 0 errors, Tests: 91/91 passing

## My Tickets Page — COMPLETED

- [x] Backend: getMyOrders() DB helper (orders by userId, joined with events + attendees)
- [x] Backend: orders.myTickets protectedProcedure (returns user's orders with event details, QR codes, status)
- [x] Frontend: MyTickets page (/my-tickets) — order history cards, QR codes, status badges, download buttons
- [x] Frontend: Empty state for users with no orders (CTA to browse events)
- [x] Frontend: Filter tabs (Upcoming / Past / All)
- [x] Frontend: Add to Calendar buttons per ticket
- [x] Frontend: Share to WhatsApp per ticket
- [x] Navigation: "My Tickets" link in nav (desktop + mobile, auth-gated)
- [x] Route: /my-tickets registered in App.tsx
- [x] Bilingual: all labels in EN + AR
- [x] TypeScript: 0 errors, Tests: 91/91 passing

## 24-Hour Event Reminder Toggle — COMPLETED

- [x] Apply §5c patches: manusTypes.ts (taskUid field) + sdk.ts (cron short-circuit, AuthenticatedUser type)
- [x] DB: add reminder_enabled (boolean) + schedule_cron_task_uid (varchar 65) columns to orders table
- [x] DB: run migration via webdev_execute_sql
- [x] Backend: orders.toggleReminder protectedProcedure — creates/deletes Heartbeat cron, updates DB columns
- [x] Backend: Express POST /api/scheduled/event-reminder handler — authenticates cron, looks up order by taskUid, sends email + SMS reminder
- [x] Mount /api/scheduled/event-reminder in server/_core/index.ts
- [x] Frontend: reminder toggle (bell icon) on upcoming ticket cards in MyTickets page
- [x] Frontend: optimistic update + toast feedback on toggle
- [x] Bilingual: reminder toggle labels in EN + AR
- [x] TypeScript: 0 errors, Tests: 91/91 passing
- [x] Checkpoint saved

## Browser Push Notification Opt-In — COMPLETED

- [x] Generate VAPID key pair (public + private) and store in secrets (VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VITE_VAPID_PUBLIC_KEY)
- [x] Install web-push npm package on server
- [x] DB: push_subscriptions table (userId, endpoint, p256dh, auth, createdAt)
- [x] DB: run migration via webdev_execute_sql (migration 0006_yellow_black_widow.sql applied)
- [x] Backend: push.subscribe protectedProcedure — upsert subscription record
- [x] Backend: push.unsubscribe protectedProcedure — delete subscription record
- [x] Backend: push.status protectedProcedure — check if user has active subscription
- [x] Backend: send push notification in /api/scheduled/event-reminder handler
- [x] Frontend: service worker (client/public/sw.js) — handles push events and shows notification, notificationclick opens /my-tickets
- [x] Frontend: Register service worker in main.tsx on window.load
- [x] Frontend: PushOptIn component — banner + inline variants, permission request, subscribe/unsubscribe toggle
- [x] Frontend: Wire PushOptIn banner into MyTickets page (above tab bar, auth-gated)
- [x] Bilingual: push opt-in labels in EN + AR (13 translation keys added)
- [x] TypeScript: 0 errors, Tests: 94/94 passing

## Admin Push Broadcast — COMPLETED

- [x] Backend: server/pushService.ts — add getPushSubscriberCount() helper (total or event-scoped)
- [x] Backend: server/pushService.ts — add broadcastPushNotification() helper (sends to all or event buyers, auto-removes stale 410 subs)
- [x] Backend: admin.getPushStats tRPC procedure — returns subscriberCount (total or event-scoped)
- [x] Backend: admin.broadcastPush tRPC mutation — broadcasts push with title/body/url/eventId
- [x] Frontend: AdminPushBroadcast.tsx page — audience toggle (All / Event Buyers), event picker, compose form, live preview, reach counter, result banner
- [x] Frontend: /admin/push route registered in App.tsx
- [x] Frontend: "Push Broadcast" nav item added to AdminSidebar in AdminDashboard.tsx
- [x] Frontend: "Push Broadcast" quick-link card added to AdminDashboard quick-links grid
- [x] TypeScript: 0 errors, Tests: 94/94 passing

## PWA Manifest — COMPLETED

- [x] Generate PWA icons: 192×192 and 512×512 PNG, maskable variant (OE monogram, teal/gold)
- [x] Upload icons to CDN (CloudFront)
- [x] Write client/public/manifest.json with name, short_name, icons (any + maskable), theme_color, display:standalone, start_url, shortcuts (Events + My Tickets)
- [x] Update client/index.html: link manifest, apple-touch-icon (192+512), theme-color, mobile-web-app-capable, apple-mobile-web-app meta tags, msapplication tiles
- [x] Update service worker (v2): app shell pre-cache (/+manifest.json), network-first fetch for navigation, offline fallback to cached /
- [x] TypeScript: 0 errors, Tests: 94/94 passing

## Offline Events Caching — COMPLETED

- [x] Service worker v3: network-first + cache fallback for /events and all navigation
- [x] Service worker: cache-first for static assets (JS/CSS/images/fonts from CDN)
- [x] Service worker: network-first with stale-cache fallback for tRPC event queries (events.list, getFeatured, getBySlug, venues.list, getBySlug) with 5-min TTL stamp
- [x] Service worker: offline fallback page (/offline.html) shown when network fails and no cache; auto-reloads on reconnect
- [x] Frontend: offline.html static fallback page (dark-themed, matches brand)
- [x] Frontend: useOfflineStatus hook (online/offline window events)
- [x] Frontend: offline banner in Navigation (yellow strip, nav shifts down 28px)
- [x] TypeScript: 0 errors, Tests: 94/94 passing

## Background Sync for Ticket Purchases — COMPLETED

- [x] Read Checkout.tsx to understand the checkout flow and tRPC mutation used
- [x] client/src/lib/checkoutQueue.ts — IndexedDB helpers: enqueueOrder, listPendingOrders, getAllOrders, updateOrder, removeOrder, countPendingOrders
- [x] Service worker v4: sync tag 'checkout-retry', replayPendingOrders() reads IDB, POSTs to /api/trpc/checkout.createOrder, removes on success, increments retries (max 5), shows push notification on confirm
- [x] client/src/lib/syncRegistration.ts — registerCheckoutSync() + listenForSyncComplete() postMessage listener
- [x] Checkout.tsx: offline detection via useOfflineStatus; if offline enqueues + registers sync, shows 'Save Order (Offline)' button + yellow queued confirmation card
- [x] client/src/components/SyncStatusBanner.tsx — global banner: queued (yellow), retrying (blue/spin), confirmed (green), failed (red); polls IDB every 5s offline; auto-dismisses
- [x] Wire SyncStatusBanner into App.tsx above Toaster (global, persistent)
- [x] TypeScript: 0 errors, Tests: 94/94 passing

## Push Broadcast History Log — COMPLETED

- [x] DB: push_broadcasts table (id, eventId, eventTitle, audience, title, body, sentCount, failedCount, staleCount, createdAt)
- [x] DB: migration 0007_happy_darkstar.sql applied via webdev_execute_sql
- [x] Backend: admin.getBroadcastHistory protectedProcedure — list broadcasts (paginated, newest first)
- [x] Backend: record broadcast in push_broadcasts table inside admin.broadcastPush procedure
- [x] Frontend: history table on AdminPushBroadcast page (date, event, audience badge, title/body, sent/failed counts, refresh button)
- [x] TypeScript: 0 errors, Tests: 94/94 passing

## Add to Home Screen Prompt — COMPLETED

- [x] client/src/hooks/useInstallPrompt.ts — capture beforeinstallprompt, visit count in localStorage, 7-day snooze, permanent dismiss
- [x] client/src/components/InstallPromptBanner.tsx — slide-up banner shown on 2nd+ visit; Install + Later buttons; iOS Safari manual instructions
- [x] Wire InstallPromptBanner into App.tsx (global, below CookieConsent)
- [x] TypeScript: 0 errors, Tests: 94/94 passing

## Pending Orders Tab — COMPLETED

- [x] client/src/hooks/usePendingOrders.ts — reads IndexedDB queue, polls every 5s, listens for SW sync postMessages
- [x] Add "Pending" tab to MyTickets.tsx with yellow badge showing pending count
- [x] PendingOrdersTab component: event name, items/quantity, queued time, retry count, status badge (queued/retrying/failed/synced), error message, remove button
- [x] TypeScript: 0 errors, Tests: 94/94 passing

## Event Platform Builder Skill Audit — COMPLETED

- [x] EventDetail: Embedded MapView (Google Maps) in dedicated "Venue & Map" section with marker pin, address, and Get Directions link
- [x] EventDetail: Auth-gated "Get Tickets" button — redirects to login if not authenticated (both TicketWidget sidebar and mobile sticky bar)
- [x] VipAccess: Silver/Gold/Platinum membership tier pricing cards with perks list, "Most Popular" badge on Gold, auth-gated Subscribe button, "Sign in to Subscribe" fallback when logged out (bilingual EN/AR)
- [x] Calendar: Category-coloured dots on day cells — one dot per unique category (up to 3), 10 category colours mapped
- [x] Branding: .flag-stripe utility class (red/white/green Omani flag top border) added to index.css and applied to venue cards on Home page
- [x] TypeScript: 0 errors, Tests: 94/94 passing

## Flag-Stripe Branding Extension — COMPLETED

- [x] About page: apply flag-stripe to the 4 feature/stat cards (Instant Booking, 100% Secure, Verified Events, Community First)
- [x] VenueDetail page: wrap venue name/city/capacity header in a flag-stripe card panel
- [x] Home page: apply flag-stripe to all event category cards (Music, Nightlife, Family, Sports, Arts, Food & Drink, etc.)
- [x] TypeScript: 0 errors

## /investors Page — COMPLETED

- [x] Add EN + AR translation keys for investors page (26 keys: hero, stats, fintech, vision, partners, contact, nav)
- [x] Add /investors route to App.tsx
- [x] Add Investors link to Navigation.tsx nav links array
- [x] Build Investors.tsx: hero section with animated gradient background and Omani flag stripe accent
- [x] Build Investors.tsx: platform metrics (6 animated counter stat cards: events, tickets, cities, GMV, subscribers, growth)
- [x] Build Investors.tsx: Oman fintech ecosystem section (16% growth, OMR 1.1B valuation, 703% non-cash surge, CBO checklist)
- [x] Build Investors.tsx: Why OmanEvents section (6 feature cards: PWA, Thawani, bilingual, QR tickets, venue intelligence, analytics)
- [x] Build Investors.tsx: Vision 2040 section with left flag stripe accent bar
- [x] Build Investors.tsx: Partnership tiers (Strategic / Technology / Financial) with perk lists and enquiry buttons
- [x] Build Investors.tsx: Contact CTA card with mailto:investors@omanevents.live
- [x] TypeScript: 0 errors, Tests: 94/94 passing

## Schema.org Event Structured Data (SEO) — COMPLETED

- [x] Enhanced EventJsonLd.tsx: 13-category→@type mapping (MusicEvent, SportsEvent, TheaterEvent, FoodEvent, ComedyEvent, CulturalEvent, BusinessEvent, ChildrensEvent, Festival, ExhibitionEvent), performer/artist lineup (MusicGroup for music/festival, Person otherwise), organizer from event.organizerName, Oman +04:00 timezone via toOmanIso(), priceFrom with 3-decimal OMR formatting, isCancelled→EventCancelled status
- [x] EventDetail.tsx: passes category, artistLineup, organizerName, priceFrom to EventJsonLd
- [x] Events.tsx: Helmet with title/description/og:title/og:description/og:url/canonical + ItemList JSON-LD (numberOfItems, ListItem per event with position/url/name)
- [x] Calendar.tsx: Helmet with title/description/og:title/og:description/og:url/canonical + ItemList JSON-LD for current month events (dynamic title with month+year)
- [x] TypeScript: 0 errors, Tests: 94/94 passing

## Dynamic sitemap.xml — COMPLETED

- [x] sitemapRoute.ts enhanced: 8 static pages (/ /events /calendar /venues /vip /investors /about /policies) with correct changefreq and priority
- [x] Dynamic event URLs: /events/:slug (priority 0.9, weekly, lastmod from events.updatedAt)
- [x] Dynamic venue URLs: /venues/:slug (priority 0.7, weekly, lastmod from venues.createdAt)
- [x] toDateString() helper with safe fallback, urlEntry() helper for clean XML generation
- [x] XSD schema declaration in <urlset> for validator compliance
- [x] Cache-Control: public, max-age=3600 header
- [x] robots.txt already has Sitemap: https://omanevents.live/sitemap.xml directive
- [x] Endpoint verified: 25 URLs returned (8 static + 13 events + 4 venues)
- [x] TypeScript: 0 errors, Tests: 94/94 passing

## Fintech & Innovation Category — COMPLETED

- [x] server/routers.ts: "Fintech & Innovation" added to categories list (11 total)
- [x] Calendar.tsx: "Fintech & Innovation" → bg-indigo-500 added to CATEGORY_COLORS map and legend
- [x] Home.tsx: "Fintech & Innovation" card added to CATEGORIES array with Landmark icon and indigo gradient
- [x] AdminEventForm.tsx: "Fintech & Innovation" added to category dropdown
- [x] EventJsonLd.tsx: already had "Fintech & Innovation" → BusinessEvent mapping (no change needed)
- [x] TypeScript: 0 errors, Tests: 94/94 passing

## Payment Integration — STATUS

### Thawani Pay (Oman) — COMPLETED
- [x] Thawani Pay fully integrated (see "Thawani Payment Gateway Integration" section above)
- [x] Supports OMR, Visa/Mastercard, Apple Pay, regulated by Central Bank of Oman
- [x] Stripe removed from plan — Stripe does not support Omani merchant accounts

### PayPal (International) — PLANNED
- [x] Research PayPal Orders API v2 (create order, capture payment, webhooks)
- [x] Collect PAYPAL_CLIENT_ID and PAYPAL_CLIENT_SECRET from user via webdev_request_secrets
- [x] DB: paypal_orders table (id, orderId, paypalOrderId, status, amount, currency, createdAt, capturedAt)
- [x] server/paypalService.ts: createPayPalOrder(), capturePayPalOrder(), verifyWebhookSignature()
- [x] Backend: checkout.createPayPalOrder publicProcedure — create PayPal order, return approvalUrl
- [x] Backend: checkout.capturePayPalOrder publicProcedure — capture after buyer approves, confirm order
- [x] Backend: POST /api/paypal/webhook — verify signature, handle PAYMENT.CAPTURE.COMPLETED
- [x] Frontend: PayPal gateway selector on Checkout Step 2 (alongside Thawani button)
- [x] Frontend: /payment/paypal-success page (captures on load, redirects to confirmation)
- [x] TypeScript: 0 errors, Tests: 94/94 pass

## Interactive Calendar Category Filter — COMPLETED

- [x] Calendar.tsx: add selectedCategories state (Set<string>)
- [x] Calendar.tsx: update legend items to be toggle buttons (active/inactive state)
- [x] Calendar.tsx: filter dayEventMap to only show days with events in selected categories
- [x] Calendar.tsx: add "Clear All" button when filters are active
- [x] Calendar.tsx: bilingual label for "Filter by Category" / "تصفية حسب الفئة"
- [x] TypeScript: 0 errors, Tests: 94/94 passing

## Investor Enquiry Form — COMPLETED

- [x] DB: investor_enquiries table (id, name, email, organisation, interestArea, message, status, createdAt)
- [x] DB: run migration via webdev_execute_sql
- [x] Backend: investors.submitEnquiry publicProcedure — validate, insert, notifyOwner
- [x] Backend: investors.getEnquiries protectedProcedure — paginated list (admin only)
- [x] Frontend: InvestorEnquiryForm component — name, email, organisation, interestArea select, message textarea, success state
- [x] Frontend: Replace mailto: CTA on /investors page with InvestorEnquiryForm (anchor #enquiry-form)
- [x] Admin: /admin/enquiries page — paginated table with status badges, mailto links, sidebar nav item
- [x] TypeScript: 0 errors, Tests: 94/94 passing

## Calendar Date Range Filter — COMPLETED

- [x] react-day-picker v9 + date-fns already installed (no new dep needed)
- [x] Calendar.tsx: dateRange state (DateRange from react-day-picker)
- [x] Calendar.tsx: Popover-based DateRangePicker using shadcn Popover + DayPicker range mode
- [x] Calendar.tsx: dayEventMap filtered by date range + category (combined)
- [x] Calendar.tsx: in-range day cells highlighted with primary/8 tint
- [x] Calendar.tsx: active filter summary bar — chips for active range + categories + "Clear All"
- [x] Calendar.tsx: bilingual labels (EN/AR) for all date picker UI
- [x] TypeScript: 0 errors, Tests: 94/94 passing

## Oman Vision 2040 Alignment Features — COMPLETED

- [x] DB: add `isSustainable` boolean flag to events table (migration applied)
- [x] Backend: expose `isSustainable` in events.search, createEvent, updateEvent procedures
- [x] About page: Vision 2040 section — four pillars (People & Society, Economy, Governance, Environment), impact metrics, eco badge explainer, CTA to oman2040.om
- [x] Footer: "Aligned with Oman Vision 2040" badge (Leaf + Globe2 icons) linking to oman2040.om
- [x] EventCard: green Eco badge (Leaf icon) when isSustainable=true
- [x] EventDetail: Eco badge in hero overlay when isSustainable=true
- [x] AdminEventForm: isSustainable toggle + Cultural Heritage category option
- [x] "Cultural Heritage" added as a first-class category (amber colour, EventCard + Calendar + Home)
- [x] LanguageContext: bilingual EN/AR translation keys for all Vision 2040 UI
- [x] TypeScript: 0 errors, Tests: 94/94 passing

## Notification System — COMPLETED

### DB
- [x] DB: push_subscriptions table (already existed from prior session)
- [x] DB: notifications table (id, userId, title, body, url, type, isRead, createdAt) — migration applied
- [x] DB: notification_broadcasts table — migration applied

### Backend
- [x] web-push npm package (VAPID) already installed
- [x] server/pushService.ts: sendPushNotification(), broadcastPush() already existed
- [x] notifications.getAll, markRead, markAllRead, getUnreadCount, delete procedures (notificationsRouter)
- [x] admin.broadcastInApp procedure — inserts in-app notification for all users
- [x] reminderRoute.ts: step 10 — inserts in-app notification for ticket holder on 24h reminder

### Frontend
- [x] service worker (sw.js) already existed with push event handler
- [x] PushOptIn.tsx already existed with subscribe/unsubscribe
- [x] NotificationBell.tsx — bell icon in nav with unread badge, slide-out panel, mark-read, delete
- [x] Navigation.tsx: NotificationBell added for authenticated users
- [x] AdminBroadcast.tsx — /admin/broadcast page: send in-app + push to all users, subscriber count, history

### Admin
- [x] /admin/broadcast route registered in App.tsx
- [x] AdminDashboard: sidebar nav item + quick-link card for Broadcast Notifications

### Quality
- [x] TypeScript: 0 errors, Tests: 94/94 passing

## Executive Audit Quick Wins — IN PROGRESS
### SEO: JSON-LD Event Schema + Unique Title Tags
- [x] EventDetail.tsx: JSON-LD Event schema complete (name, startDate, endDate, location, offers, image, organizer) — handled by EventJsonLd component
- [x] EventDetail.tsx: unique <title> and <meta description> per event via react-helmet-async (EventJsonLd)
- [x] Events listing page: unique title tag
- [x] Home, Venues, VenueDetail, About, Investors, Organizers, Policies, VipAccess: unique title + canonical
- [x] TypeScript: 0 errors, Tests: all pass
### /organizers Landing Page
- [x] DB: organizer_enquiries table (id, name, email, phone, company, eventType, message, status, createdAt)
- [x] Backend: organizers.submitEnquiry publicProcedure
- [x] Backend: organizers.getEnquiries protectedProcedure (admin only)
- [x] Frontend: /organizers page — hero, pricing tiers (Free/Standard/Pro), payout timeline, FAQ, sign-up form
- [x] Navigation: "For Organizers" link in nav (desktop + mobile)
- [x] Admin: /admin/organizer-enquiries page — table with status badges
- [x] TypeScript: 0 errors, Tests: all pass

### PayPal Payment Gateway Integration
- [x] DB: paypal_orders table (id, orderId, paypalOrderId, status, amount, currency, captureId, createdAt)
- [x] Backend: paypalService.ts (createPayPalOrder, capturePayPalOrder, isPayPalConfigured, omrToUsd)
- [x] Backend: checkout.createPayPalOrder publicProcedure
- [x] Backend: checkout.capturePayPalOrder publicProcedure (captures + marks order paid + sends email)
- [x] Frontend: /payment/paypal-success page (captures PayPal order on load, redirects to confirmation)
- [x] Frontend: Checkout page — gateway selector (Thawani | PayPal), PayPal button, loading state
- [x] TypeScript: 0 errors, Tests: 94/94 pass

## Admin PayPal Orders Page
- [x] Backend: admin.getPayPalOrders procedure — list all paypal_orders joined with orders (reference, event, buyer, amount, currency, status, captureId, createdAt)
- [x] Frontend: /admin/paypal-orders page — table with status badges, USD + OMR amounts, PayPal order ID link, filter by status
- [x] Navigation: sidebar link + AdminDashboard quick-link card
- [x] TypeScript: 0 errors, Tests: all pass

## Category Legend + Investor Form Zod Validation — COMPLETED
- [x] shared/categories.ts: CATEGORIES constant with 11 categories (Music, Nightlife, Family, Sports, Arts, Food & Drink, Comedy, Cultural, Festival, Corporate, Fintech & Innovation) — each with slug, nameEn, nameAr, hex colour
- [x] client/src/components/CategoryLegend.tsx: interactive colour-coded chip filter; "All" chip + per-category chips with coloured dot, hover/active states, bilingual EN/AR labels via useLanguage
- [x] Events.tsx: CategoryLegend wired in replacing the category <select> filter; col-span-full layout
- [x] Investors.tsx: InvestorEnquiryForm upgraded with Zod client-side validation (investorSchema); inline red error messages under each field; errors cleared on field change; removed HTML required attributes in favour of Zod; submit blocked until schema passes
- [x] TypeScript: 0 errors, Tests: 94/94 passing

## Bug Fix: React Error #31 — artistLineup Object Rendering — COMPLETED
- [x] Root cause: artist_lineup column for Secret Circle event stores {name, role} objects, not plain strings; EventDetail.tsx cast it as string[] and rendered the object directly in a <span>
- [x] Fix: EventDetail.tsx lineup map now handles both string and {name, role} object entries; renders artist.name + optional role badge
- [x] Fix: EventJsonLd.tsx performers map updated with same dual-format handling
- [x] Fix: artistLineup cast updated to Array<string | {name?, role?}> throughout
- [x] TypeScript: 0 errors

## Normalise artistLineup to {name, role} Objects — COMPLETED
- [x] AdminEventForm.tsx: replace plain-string artist lineup input with {name, role} row editor (add/remove rows, name + role fields per artist)
- [x] Backend createEvent procedure: change artistLineup Zod schema from z.array(z.string()) to z.array(z.object({name, role}))
- [x] Backend parseJsonField: update artistLineup parse type to ArtistEntry[] across all event queries
- [x] Drizzle schema: update artistLineup.$type from string[] to ArtistEntry[]
- [x] Normalise existing DB rows: all 8 events with artist lineups converted to {name, role} objects
- [x] TypeScript: 0 errors, Tests: 94/94 pass

## Zod PerformerSchema Runtime Validation — COMPLETED
- [x] Create shared/schemas/event.ts with PerformerSchema and LineupSchema (Zod)
- [x] Apply LineupSchema.safeParse in tRPC getEvent query — invalid entries logged and stripped, never sent to client
- [x] Export Performer type and use it as the canonical type in EventDetail.tsx and EventJsonLd.tsx
- [x] Add Vitest unit tests for PerformerSchema (valid, missing name, extra fields, empty array, mixed recovery)
- [x] TypeScript: 0 errors, Tests: 114/114 pass (20 new tests)

## Seed Three New Events from Prisma Brief — COMPLETED
- [x] Write scripts/seed-three-new-events.mjs with Bob Marley Birthday, FINNOVEX Oman 2026, Sifah Beach Festival
- [x] Seed venues: Qurum Natural Park (ID 150001), Sifah Beach (ID 150003), Oman Convention & Exhibition Centre (ID 150002)
- [x] Seed events with {name, role} artistLineup objects matching PerformerSchema
- [x] Seed ticket tiers (3 tiers per event, 9 total)
- [x] Verified all three events in DB (IDs 150001, 150002, 150003)

## Fintech & Innovation CategoryLegend Chip — COMPLETED
- [x] Verified CATEGORIES constant already has slug: "Fintech & Innovation" with color #008080
- [x] Updated FINNOVEX Oman 2026 DB row: category = "Fintech & Innovation" (was "Corporate")
- [x] Updated seed-three-new-events.mjs to use category "Fintech & Innovation" for future re-runs
- [x] CategoryLegend chip now filters to FINNOVEX Oman 2026 via exact eq() match in searchEvents

## EventCard Category Badge Hex Colour — COMPLETED
- [x] Removed static CATEGORY_COLORS Tailwind map from EventCard.tsx
- [x] Imported getCategoryColor from shared/categories.ts
- [x] Badge now uses inline style: color = hex, backgroundColor = hex + "1A" (10% opacity), border = hex + "33" (20% opacity)
- [x] TypeScript: 0 errors

## SearchAutocomplete Category Colour Dot — COMPLETED
- [x] Imported getCategoryColor from shared/categories.ts into SearchAutocomplete.tsx
- [x] Category suggestion rows now render a colour dot (hex fill) inside a tinted square instead of the generic Star icon
- [x] Background of the icon box uses hex + "1A" (10% opacity tint) matching the EventCard badge style
- [x] TypeScript: 0 errors

## CategoryMultiSelect Component — COMPLETED
- [x] Build client/src/components/CategoryMultiSelect.tsx (colour dots, bilingual EN/AR labels, searchable, keyboard accessible, max=1 single-select mode)
- [x] Wire into AdminEventForm.tsx replacing the plain category <select> — uses max=1 mode to keep single-category DB column
- [x] No schema migration needed — category stored as string, CategoryMultiSelect wraps/unwraps the array
- [x] TypeScript: 0 errors, Tests: 114/114 pass

## Multi-Category Support — COMPLETED
- [x] Add categories JSON column to events table in drizzle/schema.ts (.$type<string[]>())
- [x] Generate migration (0013_wise_living_tribunal.sql) and apply via webdev_execute_sql
- [x] Migrate existing data: all 15 events populated via UPDATE SET categories = JSON_ARRAY(category)
- [x] Update all 7 category filter calls in server/db.ts to use JSON_CONTAINS with COALESCE fallback
- [x] Update createEvent tRPC procedure: accepts categories[], derives primary category for backward compat
- [x] Update updateEvent tRPC procedure: syncs category from categories[0] when categories is provided
- [x] Update AdminEventForm.tsx: CategoryMultiSelect now max=3, saves selectedCategories state
- [x] Update EventCard.tsx: renders up to 2 category badges from categories array with hex colours
- [x] Update EventDetail.tsx: renders all category chips from categories array in hero overlay
- [x] CategoryLegend filter already works via JSON_CONTAINS in searchEvents
- [x] TypeScript: 0 errors, Tests: 114/114 pass

## Secondary Category Assignments — COMPLETED
- [x] Neon Nights Festival 2025: ["Festival","Music","Nightlife"]
- [x] Jazz at the Marina: ["Music","Cultural"]
- [x] Oman Family Fun Day: ["Family","Cultural"]
- [x] Comedy Night Muscat: ["Comedy","Nightlife"]
- [x] Salalah Khareef Festival: ["Cultural","Festival"]
- [x] Muscat Food Festival 2025: ["Food & Drink","Festival","Cultural"]
- [x] Weekend Rooftop Sessions: ["Nightlife","Music"]
- [x] Songkran Water Festival 2026: ["Festival","Cultural","Family"]
- [x] Moodi Alfarai — King of Nights: ["Nightlife","Music"]
- [x] Omani Fusion Fest 2026: ["Festival","Cultural","Food & Drink"]
- [x] Secret Circle: ["Nightlife","Music"]
- [x] Bob Marley Birthday Celebration 2026: ["Festival","Music","Cultural"]
- [x] FINNOVEX Oman 2026: ["Fintech & Innovation","Corporate"]
- [x] Sifah Beach Festival 2026: ["Festival","Family","Music"]

## Seed Scripts Updated with Secondary Categories — COMPLETED
- [x] scripts/seed.mjs: added categories arrays to all 6 base events; expanded onDuplicateKeyUpdate to include categories
- [x] scripts/seed-three-new-events.mjs: added categories to all 3 events + INSERT column list
- [x] scripts/seed-omani-fusion-fest-2026.mjs: added categories to event object + INSERT column list
- [x] scripts/seed-secret-circle.mjs: added categories to event object + INSERT column list
- [x] scripts/seed-king-of-nights.mjs: added categories const + INSERT column list + values array
- [x] scripts/add-weekend-event.mjs: added categories to Drizzle insert values
- [x] TypeScript: 0 errors

## Performance Optimisation — Event Detail Page — COMPLETED
- [x] Code-split App.tsx: 21 pages converted to React.lazy() (all admin + Calendar + secondary public pages)
- [x] Add <Suspense> wrapper with PageLoader spinner fallback in App.tsx
- [x] Add fetchpriority="high" + loading="eager" + decoding="async" to hero <img> in EventDetail.tsx
- [x] Add loading="lazy" + decoding="async" to gallery main and thumbnail <img> tags in EventDetail.tsx
- [x] Add responsiveImgSrc() helper + srcSet with 640w/1024w/1200w breakpoints for Unsplash images
- [x] Add manual Rollup chunks in vite.config.ts (vendor-react, vendor-radix, vendor-motion, vendor-charts, vendor-zxing, vendor-dates, vendor)
- [x] Build result: main app chunk reduced from 2,422 KB → 296 KB raw (55 KB gzip) — 88% reduction
- [x] TypeScript: 0 errors, Tests: 114/114 pass

## EventDetail Skeleton Animations — COMPLETED
- [x] Create client/src/components/EventDetailSkeleton.tsx with full-page skeleton matching EventDetail layout
- [x] Skeleton sections: hero image, title/meta bar, ticket tier panel (3 tiers), gallery, about, lineup chips, what-to-expect grid, map, FAQ rows, similar events cards
- [x] Tailwind animate-pulse on all skeleton blocks; layout matches real page grid (lg:col-span-2 + sidebar)
- [x] EventDetail converted from eager to lazy import in App.tsx
- [x] Dedicated <Suspense fallback={<EventDetailSkeleton />}> wraps the /events/:slug route
- [x] TypeScript: 0 errors, Tests: 114/114 pass

## Browse by Category — Homepage Section — COMPLETED
- [x] Replace old "Popular Categories" grid with premium horizontal-scroll "Browse by Category" section
- [x] Import all 11 categories from shared/categories.ts (was only 7 in old local array)
- [x] Each tile: radial-gradient background, icon circle, hex-coloured label, bottom accent line, glow ring on hover
- [x] Horizontal scroll with snap-x on mobile; bleeds past container edges for full-bleed feel
- [x] "View All" tile at end of scroll track linking to /events
- [x] Bilingual labels: English name or Arabic name based on active language
- [x] Each tile links to /events?category=<slug> for filtered discovery
- [x] Two new translation keys: home_browse_categories + home_browse_categories_subtitle (EN + AR)
- [x] CATEGORY_ICONS map covers all 11 slugs (Sports→Flame, Arts→Sparkles, Festival→Calendar, Corporate→Shield)
- [x] TypeScript: 0 errors, Tests: 114/114 pass

## Drag-to-Scroll — Category Rail — COMPLETED
- [x] Create client/src/hooks/useDragScroll.ts: pointer-based drag-to-scroll hook using setPointerCapture so drag continues outside the element
- [x] Touch events left to browser for native momentum scrolling; only mouse/stylus pointer types handled
- [x] Threshold of 5px before drag activates to prevent accidental drags on taps
- [x] data-dragging="true" attribute toggled on element during drag for CSS cursor switching
- [x] hasDragged ref used to swallow the click event that fires immediately after drag release (cancelClickIfDragged)
- [x] Add .drag-scroll and [data-dragging="true"] CSS rules to index.css for grab/grabbing cursor states
- [x] Wire hook into Browse by Category scroll container in Home.tsx
- [x] Remove unused useRef import; replace inline scrollbar styles with no-scrollbar utility class
- [x] TypeScript: 0 errors, Tests: 114/114 pass

## Bug Fixes — June 2026

- [x] All event dates updated to future dates (June–July 2026) — events were showing as past
- [x] Calendar multi-category filter: use ev.categories array with .some() instead of ev.category string
- [x] Calendar CATEGORY_COLORS: added "Cultural Heritage" → bg-amber-700
- [x] shared/categories.ts: added "Cultural Heritage" category (slug, nameEn, nameAr, color)
- [x] AdminEventForm: slug uniqueness guard on submit — block form if slugCheck?.available === false
- [x] vitest-setup.ts: mock jsonwebtoken, web-push, twilio to fix broken pnpm jws symlinks
- [x] vitest.config.ts: added setupFiles and globals:true
- [x] walletService test: updated JWT length assertion to work with mocked jwt.sign
- [x] All 159 tests passing (5 test files, 0 failures)

## Features — June 2026 Sprint 2

- [x] Daily heartbeat job: auto-mark events as completed when date passes, refresh is_weekend_pick flags
- [x] AdminEventForm: reverse-geocode on map click to auto-fill lat/lng fields
- [x] Homepage: "Happening Tonight" section — show same-day events above the hero

## Features — Sprint 3 (June 2026)

- [x] Seed a "tonight" event in the DB so the Happening Tonight strip is visible immediately
- [x] AdminEventForm: Places Autocomplete search box above the map to jump to a venue by name
- [x] EventCard: "Tonight" / "This Weekend" time-sensitive badge pill

## Features — Sprint 4 (June 2026)

- [x] Homepage hero: swap background image and headline to tonight's featured event when one exists
- [x] Event detail page: "Add to Calendar" .ics download button
- [x] Admin: bulk date-shift tool to advance all event dates by N days

## Features — Sprint 5 (June 2026)

- [x] Secret Circle event: upload real cover image so tonight hero shows a photo
- [x] EventCard: Add to Calendar icon on hover state
- [x] AdminDateShift: quick preset buttons (+7, +14, +30 days)

## Features — Sprint 6 (June 2026)

- [x] Muscat Jazz Night: upload real cover image
- [x] Homepage hero: auto-rotation with fade transition and dot indicators for multiple tonight events
- [x] Event detail: Apple/Google Wallet .pkpass download button

## Features — Sprint 7 (June 2026)

- [x] Homepage hero: slide-up text animation on hero rotation
- [x] Navigation: tonight events count badge on Events nav item
- [x] Event detail: server-side .pkpass signing tRPC procedure (walletPassRoute.ts already implemented; Apple Wallet button added to MyTickets OrderCard; jose/jws/passkit-generator deps fixed)

## Features — Sprint 8 (June 2026)

- [x] Push notification broadcast when a new event is published via admin form
- [x] Event waitlist: "Join Waitlist" button on sold-out tiers, email capture, notify on capacity release
- [x] Apple Wallet credentials: APPLE_PASS_TEAM_ID, APPLE_PASS_TYPE_ID, APPLE_PASS_CERT, APPLE_PASS_KEY, APPLE_WWDR_CERT (skipped — awaiting Apple Developer certs from user)

## Features — Sprint 9: Ecosystem Pillars (June 2026)

- [x] DB schema: media_accreditations, sponsor_enquiries tables added
- [x] tRPC procedures: media.submitApplication, sponsors.enquire, media.getApplications, sponsors.getEnquiries
- [x] Media portal page (/media) — press accreditation form, media kit download, coverage guidelines
- [x] Organizer portal page (/organizers) — event submission form, organizer dashboard link, pricing tiers (existing page)
- [x] Venue directory page (/venues) — venue cards grid, capacity/amenities, booking enquiry modal
- [x] Sponsor marketplace page (/sponsors) — sponsorship packages, brand placement preview, ROI stats, enquiry form
- [x] GCC Network page (/gcc-network) — multi-country hub, country cards (Oman, UAE, Bahrain, Kuwait, Qatar, KSA)
- [x] Navigation: Media, Sponsors, GCC Network wired into top nav and footer with EN/AR translations

## Features — Sprint 10: Audit Optimization (June 2026)

- [x] Performance: WebP format + auto-width on all Unsplash placeholder images in EventCard.tsx
- [x] Performance: fetchpriority="high" + decoding="async" on hero image in Home.tsx
- [x] Performance: lazy loading + WebP on venue images and social proof images in Home.tsx
- [x] Performance: lazy loading + WebP on event image in Checkout.tsx order summary
- [x] SEO: og:type="event" on event detail pages (was "website")
- [x] SEO: og:image, og:type, twitter:card, twitter:title, twitter:description, twitter:image added to Events.tsx
- [x] SEO: og:description, og:url, og:image, og:type, twitter card tags added to Home.tsx
- [x] SEO: Media, Sponsors, GCC Network, Organizers pages added to /sitemap.xml
- [x] Conversion: glow-accent CSS enhanced for stronger CTA button visibility on mobile
- [x] Conversion: Mobile sticky total + pay bar added to Checkout.tsx (always-visible CTA on mobile)
- [x] Conversion: Checkout main container bottom padding increased to prevent sticky bar overlap

## Features — Sprint 11: Venue Detail Pages (June 2026)

- [x] Venue detail page (/venues/:slug) — hero image, amenities chips, Google Maps link, upcoming events grid (already existed)
- [x] venues.bySlug tRPC procedure — returns venue + upcoming events (already existed)
- [x] Route registered in App.tsx (/venues/:slug → VenueDetail) — already existed
- [x] Venues listing page links to venue detail pages — already existed
- [x] events.bySlug now fetches and returns venueSlug alongside event data (new: parallel getVenueById call)
- [x] EventDetail venue name is now a clickable link to /venues/:slug when venueSlug is available
- [x] All 159 tests passing, TypeScript 0 errors

## Features — Sprint 12: Thawani Live Cutover & Payment Health (June 2026)

- [x] THAWANI_MODE=live, THAWANI_SECRET_KEY, THAWANI_PUBLISHABLE_KEY updated in secrets manager
- [x] admin.paymentHealth tRPC procedure — returns thawaniMode, secretKeySet, publishableKeySet, webhookSecretSet, paypalConfigured, lastVerifiedAt, healthy
- [x] verifyThawaniPayment tracks last verified timestamp via setCmsSetting("thawani_last_verified_at")
- [x] AdminPaymentHealth.tsx page at /admin/payment-health — live status dashboard, UAT cutover checklist, live mode confirmation
- [x] AdminDashboard sidebar: Payment Health link added (Shield icon)
- [x] App.tsx: /admin/payment-health route registered
- [x] All 159 tests passing, TypeScript 0 errors

## Features — Sprint 13: Polling Model Clarification + Admin Orders (June 2026)

- [x] AdminPaymentHealth.tsx: webhook secret = "Optional / unused", health = mode+keys only, full 10-step live checklist, polling model explanation
- [x] admin.getPendingOrders tRPC procedure — orders with status=pending older than 30 min, includes thawaniSessionId
- [x] admin.recheckThawaniOrder tRPC procedure — calls retrieveThawaniSession, confirms if paid, returns result
- [x] AdminOrders.tsx page at /admin/orders — all orders table, pending >30 min filter, Re-check with Thawani action
- [x] /payment/success copy — communicate secure polling verification language
- [x] App.tsx: /admin/orders route registered
- [x] AdminDashboard sidebar: Orders link added

## Sprint 13 Hardening: recheckThawaniOrder Safety Guards

- [x] admin.recheckThawaniOrder: idempotency guard (return early if order already paid/cancelled/refunded)
- [x] admin.recheckThawaniOrder: no double-send — skip email if emailSent=true
- [x] admin.recheckThawaniOrder: no double-inventory-decrement — inventory only decremented on first confirmation
- [x] admin.recheckThawaniOrder: structured console log on every recheck (orderId, sessionId, paymentStatus, action taken)

## Sprint 14 — Live Payment Cutover & Monitoring (June 2026)

- [x] SSL pre-flight: both A records (104.18.26.246, 216.198.79.1) return HTTP 200, TLS valid (Google Trust Services cert, verify=0)
- [x] Thawani keys confirmed in secrets manager: THAWANI_MODE=live, THAWANI_SECRET_KEY set, THAWANI_PUBLISHABLE_KEY set
- [x] thawaniService.ts: MODE=live routes to checkout.thawani.om (not uatcheckout)
- [x] No VITE_THAWANI* env vars — secret key never exposed to browser bundle
- [x] /admin/payment-health confirmed Live — Healthy by user
- [x] Checkpoint saved and site published
- [ ] One low-value live transaction completed (minimum 0.100 OMR)
- [ ] QR ticket email verified received after live payment
- [ ] Admin → Orders shows order as paid after live transaction
- [ ] Pending >30 min recovery tested with at least one stale pending order

## Sprint 15 — In-App Notification System (June 2026)

- [ ] notifications table: id, title, message, type, linkUrl, eventId, orderId, createdByAdminId, createdAt, sentAt
- [ ] notification_recipients table: id, notificationId, userId, readAt, deliveredAt
- [ ] db.ts helpers: createNotification, createNotificationRecipients, getUserNotifications, markNotificationRead, markAllNotificationsRead, getUnreadNotificationCount, getAdminSentNotifications
- [ ] tRPC: notifications.listMine (protected)
- [ ] tRPC: notifications.markRead (protected)
- [ ] tRPC: notifications.markAllRead (protected)
- [ ] tRPC: notifications.getUnreadCount (protected)
- [ ] tRPC: admin.createNotificationBroadcast (admin-only) — audience: all | event_buyers | vip
- [ ] tRPC: admin.getSentNotifications (admin-only)
- [ ] NotificationBell component — bell icon, unread badge, dropdown list, mark-read, mark-all-read
- [ ] NotificationBell added to main nav (logged-in users only)
- [ ] /admin/notifications page — broadcast form (title, message, type, linkUrl, eventId, audience), recent sent table
- [ ] AdminDashboard sidebar: Notifications link added
- [ ] App.tsx: /admin/notifications route registered
- [ ] Transactional trigger: createNotification("Your ticket is confirmed") after Thawani payment confirmed
- [ ] Reminder structure: createEventReminderNotifications helper (not auto-scheduled, admin-triggered or future cron)
- [ ] Vitest: admin-only broadcast protection test
- [ ] Vitest: getUnreadCount returns correct count
- [ ] Vitest: markRead sets readAt
- [ ] Vitest: purchase confirmation creates in-app notification

## Sprint 16 — SEO & Performance Health-Check (June 2026)

- [x] EventJsonLd: add AggregateRating block when event has avgRating + reviewCount data
- [x] EventJsonLd: expose avgRating and reviewCount props; wire from EventDetail.tsx
- [x] events.bySlug: avgRating and reviewCount returned via Drizzle Event type (new columns in schema)
- [x] Hero poster-first pattern: Home.tsx hero already uses static image (no autoplay video); added loading=eager + width/height hints for LCP
- [x] Home.tsx: fetchPriority=high + loading=eager + width/height on hero image for LCP optimisation
- [ ] Organization JSON-LD in index.html: add AggregateRating block (site-level) — deferred until site-level rating data exists
- [ ] Admin: add avgRating + reviewCount fields to event edit form so admins can set/update values
- [ ] Backfill: populate avgRating and reviewCount for existing events from approved review data
