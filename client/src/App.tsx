import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Helmet } from "react-helmet-async";
import { Route, Switch } from "wouter";
import { lazy, Suspense } from "react";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import { LanguageProvider } from "./contexts/LanguageContext";
import CookieConsent from "./components/CookieConsent";
import SyncStatusBanner from "./components/SyncStatusBanner";
import InstallPromptBanner from "./components/InstallPromptBanner";

const websiteJsonLd = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: "Oman Events",
  url: "https://omanevents.live",
  description: "Discover and book tickets for the best concerts, festivals, and experiences in Oman.",
  potentialAction: {
    "@type": "SearchAction",
    target: {
      "@type": "EntryPoint",
      urlTemplate: "https://omanevents.live/events?q={search_term_string}",
    },
    "query-input": "required name=search_term_string",
  },
};

// ─── Critical public pages (eager — needed for first paint) ──────────────────
import Home from "./pages/Home";
import Events from "./pages/Events";
import EventDetail from "./pages/EventDetail";
import Contact from "./pages/Contact";
import AdminPlaceholder from "./pages/AdminPlaceholder";
import NotFound from "@/pages/NotFound";



// ─── Secondary public pages (lazy) ───────────────────────────────────────────
const Checkout = lazy(() => import("./pages/Checkout"));
const Confirmation = lazy(() => import("./pages/Confirmation"));
const Venues = lazy(() => import("./pages/Venues"));
const VenueDetail = lazy(() => import("./pages/VenueDetail"));
const About = lazy(() => import("./pages/About"));
const Policies = lazy(() => import("./pages/Policies"));
const Calendar = lazy(() => import("./pages/Calendar"));
const VipAccess = lazy(() => import("./pages/VipAccess"));
const MyTickets = lazy(() => import("./pages/MyTickets"));
const Login = lazy(() => import("./pages/Login"));
const Investors = lazy(() => import("./pages/Investors"));
const Organizers = lazy(() => import("./pages/Organizers"));
const PaymentSuccess = lazy(() => import("./pages/PaymentSuccess"));
const PaymentCancel = lazy(() => import("./pages/PaymentCancel"));
const PayPalSuccess = lazy(() => import("./pages/PayPalSuccess"));

// ─── Admin pages (lazy — never needed by public visitors) ────────────────────
const AdminDashboard = lazy(() => import("./pages/admin/AdminDashboard"));
const AdminEvents = lazy(() => import("./pages/admin/AdminEvents"));
const AdminEventForm = lazy(() => import("./pages/admin/AdminEventForm"));
const AdminAnalytics = lazy(() => import("./pages/admin/AdminAnalytics"));
const AdminAttendees = lazy(() => import("./pages/admin/AdminAttendees"));
const AdminCMS = lazy(() => import("./pages/admin/AdminCMS"));
const AdminVenues = lazy(() => import("./pages/admin/AdminVenues"));
const AdminQRScanner = lazy(() => import("./pages/admin/AdminQRScanner"));
const AdminPushBroadcast = lazy(() => import("./pages/admin/AdminPushBroadcast"));
const AdminInvestorEnquiries = lazy(() => import("./pages/admin/AdminInvestorEnquiries"));
const AdminOrganizerEnquiries = lazy(() => import("./pages/admin/AdminOrganizerEnquiries"));
const AdminPayPalOrders = lazy(() => import("./pages/admin/AdminPayPalOrders"));
const AdminPaymentHealth = lazy(() => import("./pages/admin/AdminPaymentHealth"));
const AdminOrders = lazy(() => import("./pages/admin/AdminOrders"));
const AdminBroadcast = lazy(() => import("./pages/admin/AdminBroadcast"));
const AdminDateShift = lazy(() => import("./pages/admin/AdminDateShift"));

// ─── Ecosystem pillar pages (lazy) ────────────────────────────────────────────
const Media = lazy(() => import("./pages/Media"));
const Sponsors = lazy(() => import("./pages/Sponsors"));
const GCCNetwork = lazy(() => import("./pages/GCCNetwork"));

// ─── Page-level loading fallback ─────────────────────────────────────────────
function PageLoader() {
  return (
    <div className="min-h-screen bg-[#0B0B0F] flex items-center justify-center">
      <div className="w-8 h-8 rounded-full border-2 border-primary border-t-transparent animate-spin" />
    </div>
  );
}

function Router() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Switch>
        <Route path="/" component={Home} />
        <Route path="/events" component={Events} />
        <Route path="/events/:slug" component={EventDetail} />
        <Route path="/checkout/:eventSlug" component={Checkout} />
        <Route path="/confirmation/:reference" component={Confirmation} />
        <Route path="/payment/success" component={PaymentSuccess} />
        <Route path="/payment/paypal-success" component={PayPalSuccess} />
        <Route path="/payment/cancel" component={PaymentCancel} />
        <Route path="/venues" component={Venues} />
        <Route path="/venues/:slug" component={VenueDetail} />
        <Route path="/about" component={About} />
        <Route path="/investors" component={Investors} />
        <Route path="/organizers" component={Organizers} />
        <Route path="/policies/:type" component={Policies} />
        <Route path="/calendar" component={Calendar} />
        <Route path="/vip" component={VipAccess} />
        <Route path="/my-tickets" component={MyTickets} />
        <Route path="/login" component={Login} />
        <Route path="/contact" component={Contact} />
        {/* Ecosystem pillar routes */}
        <Route path="/media" component={Media} />
        <Route path="/sponsors" component={Sponsors} />
        <Route path="/gcc-network" component={GCCNetwork} />
        {/* Admin routes */}
        <Route path="/admin" component={AdminPlaceholder} />
        <Route path="/admin/events" component={AdminEvents} />
        <Route path="/admin/events/new" component={AdminEventForm} />
        <Route path="/admin/events/:id/edit" component={AdminEventForm} />
        <Route path="/admin/analytics" component={AdminAnalytics} />
        <Route path="/admin/events/:id/analytics" component={AdminAnalytics} />
        <Route path="/admin/events/:id/attendees" component={AdminAttendees} />
        <Route path="/admin/cms" component={AdminCMS} />
        <Route path="/admin/venues" component={AdminVenues} />
        <Route path="/admin/checkin" component={AdminQRScanner} />
        <Route path="/admin/push" component={AdminPushBroadcast} />
        <Route path="/admin/enquiries" component={AdminInvestorEnquiries} />
        <Route path="/admin/organizer-enquiries" component={AdminOrganizerEnquiries} />
        <Route path="/admin/paypal-orders" component={AdminPayPalOrders} />
        <Route path="/admin/payment-health" component={AdminPaymentHealth} />
        <Route path="/admin/orders" component={AdminOrders} />
        <Route path="/admin/broadcast" component={AdminBroadcast} />
        <Route path="/admin/date-shift" component={AdminDateShift} />
        <Route path="/404" component={NotFound} />
        <Route component={NotFound} />
      </Switch>
    </Suspense>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="dark">
        <LanguageProvider>
          <TooltipProvider>
            {/* Site-wide default meta + WebSite structured data */}
            <Helmet defaultTitle="Oman Events — Premium Event Ticketing" titleTemplate="%s — Oman Events">
              <meta name="description" content="Discover and book tickets for the best concerts, festivals, and experiences in Oman. Instant booking, zero hassle." />
              <meta property="og:site_name" content="Oman Events" />
              <meta property="og:type" content="website" />
              <meta property="og:image" content="https://omanevents.live/og-default.png" />
              <meta property="og:image:width" content="1456" />
              <meta property="og:image:height" content="816" />
              <meta property="og:image:alt" content="Oman Events — Discover &amp; Book the Best Events in Oman" />
              <meta name="twitter:card" content="summary_large_image" />
              <meta name="twitter:image" content="https://omanevents.live/og-default.png" />
              <script type="application/ld+json">{JSON.stringify(websiteJsonLd)}</script>
            </Helmet>
            <SyncStatusBanner />
            <Toaster theme="dark" position="top-right" />
            <Router />
            <CookieConsent />
            <InstallPromptBanner />
          </TooltipProvider>
        </LanguageProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
