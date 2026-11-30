import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, Flame, Sparkles, X, Filter } from "lucide-react";
import { useMemo, useState, useRef, useEffect } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { Helmet } from "react-helmet-async";
import { Link } from "wouter";
import { DateRange, DayPicker } from "react-day-picker";
import { format, isWithinInterval, startOfDay, endOfDay, isSameDay } from "date-fns";
import { motion, AnimatePresence, type Variants } from "framer-motion";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Tooltip, TooltipTrigger, TooltipContent } from "@/components/ui/tooltip";
import EventCard from "../components/EventCard";
import Footer from "../components/Footer";
import Navigation from "../components/Navigation";
import RecommendationRow from "../components/RecommendationRow";
import SearchAutocomplete from "../components/SearchAutocomplete";
import WhatsAppButton from "../components/WhatsAppButton";
import { useLanguage } from "../contexts/LanguageContext";
import { trpc } from "../lib/trpc";

// ─── Animation variants ───────────────────────────────────────────────────────

/** Fade + slight scale-up: used for the calendar grid when filters change */
const gridVariants: Variants = {
  hidden: { opacity: 0, scale: 0.985 },
  visible: {
    opacity: 1,
    scale: 1,
    transition: { duration: 0.28, ease: [0.25, 0.46, 0.45, 0.94] },
  },
  exit: {
    opacity: 0,
    scale: 0.985,
    transition: { duration: 0.18, ease: "easeIn" },
  },
};

/** Slide-up + fade: used for each event card in the selected-day panel */
const cardVariants: Variants = {
  hidden: { opacity: 0, y: 14 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.055, duration: 0.3, ease: [0.25, 0.46, 0.45, 0.94] },
  }),
  exit: { opacity: 0, y: -8, transition: { duration: 0.15, ease: "easeIn" } },
};

/** Slide-down + fade: used for the active-filter summary bar */
const filterBarVariants: Variants = {
  hidden: { opacity: 0, height: 0, marginBottom: 0 },
  visible: {
    opacity: 1,
    height: "auto",
    marginBottom: 0,
    transition: { duration: 0.25, ease: [0.25, 0.46, 0.45, 0.94] },
  },
  exit: {
    opacity: 0,
    height: 0,
    transition: { duration: 0.2, ease: "easeIn" },
  },
};

/** Fade-in: used for individual filter chips */
const chipVariants: Variants = {
  hidden: { opacity: 0, scale: 0.85 },
  visible: { opacity: 1, scale: 1, transition: { duration: 0.2 } },
  exit: { opacity: 0, scale: 0.85, transition: { duration: 0.15 } },
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatMonthYear(date: Date, locale: string) {
  return date.toLocaleDateString(locale === "ar" ? "ar-OM" : "en-GB", { month: "long", year: "numeric" });
}

function getDaysInMonth(year: number, month: number) {
  return new Date(year, month + 1, 0).getDate();
}

function getFirstDayOfMonth(year: number, month: number) {
  return new Date(year, month, 1).getDay();
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function Calendar() {
  const { t, isRTL, language } = useLanguage();
  const today = useMemo(() => new Date(), []);
  const [viewDate, setViewDate] = useState(new Date(today.getFullYear(), today.getMonth(), 1));
  const [selectedDay, setSelectedDay] = useState<number | null>(null);
  const [activeCategories, setActiveCategories] = useState<Set<string>>(new Set());
  const [dateRange, setDateRange] = useState<DateRange | undefined>(undefined);
  const [datePickerOpen, setDatePickerOpen] = useState(false);

  // A key that changes whenever filters change — used to remount the grid with animation
  const filterVersion = useRef(0);
  const prevCategories = useRef<string>("");
  const prevRange = useRef<string>("");

  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();
  const daysInMonth = getDaysInMonth(year, month);
  const firstDay = getFirstDayOfMonth(year, month);

  // Fetch events for the current month view
  const monthStart = useMemo(() => new Date(year, month, 1), [year, month]);
  const monthEnd = useMemo(() => new Date(year, month + 1, 0, 23, 59, 59), [year, month]);
  const { data: monthData, isLoading: monthDataLoading, isFetching: monthDataFetching } = trpc.events.search.useQuery({
    dateFrom: monthStart,
    dateTo: monthEnd,
    limit: 100,
    sort: "soonest",
  });

  // Highlighted events this week and this month
  const { data: weekEvents = [], isLoading: weekLoading } = trpc.recommendations.highlightedThisWeek.useQuery({ limit: 8 });
  const { data: monthEvents = [], isLoading: monthLoading } = trpc.recommendations.highlightedThisMonth.useQuery({ limit: 8 });

  // Track a brief "transitioning" state whenever filters change so the skeleton
  // flashes for a short moment even if the data is already cached.
  const [isTransitioning, setIsTransitioning] = useState(false);

  // Build a map: day → events (filtered by active categories + date range)
  const dayEventMap = useMemo(() => {
    const map: Record<number, any[]> = {};
    const allEvents = monthData?.events ?? [];
    let filtered = activeCategories.size > 0
      ? allEvents.filter((ev: any) => {
          // Support both multi-category (categories array) and legacy single category
          const cats: string[] = Array.isArray(ev.categories) && ev.categories.length > 0
            ? ev.categories
            : ev.category ? [ev.category] : [];
          return cats.some((c: string) => activeCategories.has(c));
        })
      : allEvents;

    if (dateRange?.from) {
      const rangeStart = startOfDay(dateRange.from);
      const rangeEnd = dateRange.to ? endOfDay(dateRange.to) : endOfDay(dateRange.from);
      filtered = filtered.filter((ev: any) =>
        isWithinInterval(new Date(ev.date), { start: rangeStart, end: rangeEnd })
      );
    }

    for (const ev of filtered) {
      const d = new Date(ev.date).getDate();
      if (!map[d]) map[d] = [];
      map[d].push(ev);
    }
    return map;
  }, [monthData, activeCategories, dateRange]);

  // Derive an animation key from the current filter state
  const catKey = Array.from(activeCategories).sort().join(",");
  const rangeKey = dateRange?.from
    ? `${dateRange.from.toISOString()}_${dateRange.to?.toISOString() ?? ""}`
    : "";

  // Flash skeleton for 350 ms whenever the filter key changes
  useEffect(() => {
    if (selectedDay !== null) {
      setIsTransitioning(true);
      const t = setTimeout(() => setIsTransitioning(false), 350);
      return () => clearTimeout(t);
    }
  }, [catKey, rangeKey]); // eslint-disable-line react-hooks/exhaustive-deps
  if (catKey !== prevCategories.current || rangeKey !== prevRange.current) {
    filterVersion.current += 1;
    prevCategories.current = catKey;
    prevRange.current = rangeKey;
  }
  const gridAnimKey = `${filterVersion.current}-${year}-${month}`;

  const selectedEvents = selectedDay ? (dayEventMap[selectedDay] ?? []) : [];

  const toggleCategory = (cat: string) => {
    setActiveCategories(prev => {
      const next = new Set(prev);
      if (next.has(cat)) next.delete(cat);
      else next.add(cat);
      return next;
    });
    setSelectedDay(null);
  };

  const clearCategoryFilter = () => {
    setActiveCategories(new Set());
    setSelectedDay(null);
  };

  const clearDateRange = () => {
    setDateRange(undefined);
    setSelectedDay(null);
  };

  const clearAllFilters = () => {
    setActiveCategories(new Set());
    setDateRange(undefined);
    setSelectedDay(null);
  };

  const hasActiveFilters = activeCategories.size > 0 || !!dateRange?.from;

  // Total filtered events across all days in the current month view
  const filteredEventCount = useMemo(
    () => Object.values(dayEventMap).reduce((sum, evs) => sum + evs.length, 0),
    [dayEventMap]
  );
  const totalEventCount = useMemo(
    () => (monthData?.events ?? []).length,
    [monthData]
  );
  const isFiltered = hasActiveFilters;

  const dateRangeLabel = useMemo(() => {
    if (!dateRange?.from) return t.cal_date_range_placeholder;
    const fromStr = format(dateRange.from, "dd MMM yyyy");
    if (!dateRange.to || isSameDay(dateRange.from, dateRange.to)) return fromStr;
    return `${fromStr} – ${format(dateRange.to, "dd MMM yyyy")}`;
  }, [dateRange, t]);

  const CATEGORY_COLORS: Record<string, string> = {
    "Music":       "bg-purple-500",
    "Nightlife":   "bg-blue-500",
    "Family":      "bg-green-500",
    "Sports":      "bg-orange-500",
    "Arts":        "bg-pink-500",
    "Food & Drink": "bg-yellow-500",
    "Comedy":      "bg-cyan-500",
    "Cultural":    "bg-amber-500",
    "Festival":    "bg-red-500",
    "Corporate":   "bg-slate-400",
    "Fintech & Innovation": "bg-indigo-500",
    "Cultural Heritage": "bg-amber-700",
  };
  const getCategoryColor = (category: string) => CATEGORY_COLORS[category] ?? "bg-primary";

  const prevMonth = () => { setViewDate(new Date(year, month - 1, 1)); setSelectedDay(null); };
  const nextMonth = () => { setViewDate(new Date(year, month + 1, 1)); setSelectedDay(null); };

  const locale = language === "ar" ? "ar-OM" : "en-GB";
  const dayNames = language === "ar"
    ? ["أح", "إث", "ثل", "أر", "خم", "جم", "سب"]
    : ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  const calendarItemListJsonLd = monthData?.events && monthData.events.length > 0
    ? {
        "@context": "https://schema.org",
        "@type": "ItemList",
        name: `Oman Events — ${viewDate.toLocaleString("en-GB", { month: "long", year: "numeric" })} Calendar`,
        url: "https://omanevents.live/calendar",
        numberOfItems: monthData.events.length,
        itemListElement: monthData.events.map((ev: any, idx: number) => ({
          "@type": "ListItem",
          position: idx + 1,
          url: `https://omanevents.live/events/${ev.slug}`,
          name: ev.title,
        })),
      }
    : null;

  return (
    <div dir={isRTL ? "rtl" : "ltr"} className="min-h-screen bg-[#0B0B0F]">
      <Helmet>
        <title>Calendar — Oman Events | Browse Events by Date</title>
        <meta name="description" content="View all upcoming events in Oman on an interactive calendar. Filter by month, click any day to see what's on, and book tickets instantly." />
        <meta property="og:title" content="Calendar — Oman Events" />
        <meta property="og:description" content="Browse events in Oman by date on the interactive calendar." />
        <meta property="og:url" content="https://omanevents.live/calendar" />
        <link rel="canonical" href="https://omanevents.live/calendar" />
        {calendarItemListJsonLd && (
          <script type="application/ld+json">{JSON.stringify(calendarItemListJsonLd)}</script>
        )}
      </Helmet>
      <Navigation />
      <div className="pt-20">
        {/* ─── Header ─────────────────────────────────────────────────────────── */}
        <div className="bg-gradient-to-b from-[#14141C] to-[#0B0B0F] border-b border-white/5 py-10">
          <div className="container">
            <div className="flex items-center gap-3 mb-2">
              <CalendarIcon className="w-7 h-7 text-primary" />
              <h1 className="text-3xl font-black text-white">{t.cal_title}</h1>
            </div>
            <p className="text-white/50 text-sm mb-6">{t.cal_subtitle}</p>
            <div className="max-w-xl">
              <SearchAutocomplete variant="hero" placeholder={t.nav_search_placeholder} />
            </div>
          </div>
        </div>

        {/* ─── Calendar Grid ───────────────────────────────────────────────────── */}
        <div className="container py-8">
          {/*
            AnimatePresence + key swap: whenever gridAnimKey changes (filter applied),
            the old grid fades/scales out and the new one fades/scales in.
          */}
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={gridAnimKey}
              variants={gridVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="bg-[#14141C]/60 border border-white/8 rounded-2xl overflow-hidden"
            >
              {/* Month navigation */}
              <div className="flex items-center justify-between px-6 py-4 border-b border-white/8">
                <button
                  onClick={prevMonth}
                  className="p-2 rounded-lg hover:bg-white/5 text-white/60 hover:text-white transition-colors"
                  aria-label="Previous month"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <h2 className="text-lg font-bold text-white">{formatMonthYear(viewDate, language)}</h2>
                <button
                  onClick={nextMonth}
                  className="p-2 rounded-lg hover:bg-white/5 text-white/60 hover:text-white transition-colors"
                  aria-label="Next month"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </div>

              {/* Day headers */}
              <div className="grid grid-cols-7 border-b border-white/5">
                {dayNames.map((d) => (
                  <div key={d} className="py-2 text-center text-xs font-semibold text-white/40 uppercase tracking-wider">
                    {d}
                  </div>
                ))}
              </div>

              {/* Day cells */}
              <div className="grid grid-cols-7">
                {Array.from({ length: firstDay }).map((_, i) => (
                  <div key={`empty-${i}`} className="h-16 border-b border-r border-white/5" />
                ))}
                {Array.from({ length: daysInMonth }).map((_, i) => {
                  const day = i + 1;
                  const isToday = today.getFullYear() === year && today.getMonth() === month && today.getDate() === day;
                  const hasEvents = !!(dayEventMap[day]?.length);
                  const isSelected = selectedDay === day;
                  const thisDate = new Date(year, month, day);
                  const inRange = dateRange?.from
                    ? isWithinInterval(thisDate, {
                        start: startOfDay(dateRange.from),
                        end: dateRange.to ? endOfDay(dateRange.to) : endOfDay(dateRange.from),
                      })
                    : false;

                  return (
                    <button
                      key={day}
                      onClick={() => setSelectedDay(isSelected ? null : day)}
                      className={`h-16 border-b border-r border-white/5 flex flex-col items-center justify-start pt-2 gap-1 transition-all duration-200 ${
                        isSelected
                          ? "bg-primary/20 border-primary/30"
                          : inRange
                          ? "bg-primary/8"
                          : hasEvents
                          ? "hover:bg-white/5 cursor-pointer"
                          : "cursor-default"
                      }`}
                    >
                      <span className={`w-7 h-7 flex items-center justify-center rounded-full text-sm font-semibold transition-colors duration-200 ${
                        isToday
                          ? "bg-primary text-white"
                          : isSelected
                          ? "text-primary"
                          : inRange
                          ? "text-primary/80"
                          : "text-white/70"
                      }`}>
                        {day}
                      </span>
                      {hasEvents && (
                        <div className="flex gap-0.5">
                          {Array.from(
                            new Map(
                              (dayEventMap[day] ?? []).map((ev: any) => [ev.category, ev])
                            ).values()
                          ).slice(0, 3).map((ev: any, di: number) => (
                            <span
                              key={di}
                              className={`w-1.5 h-1.5 rounded-full ${getCategoryColor(ev.category)} opacity-80`}
                            />
                          ))}
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </motion.div>
          </AnimatePresence>

          {/* ─── Filter Panel ─────────────────────────────────────────────────── */}
          <div className="mt-5 space-y-4">

            {/* Dynamic event count badge */}
            <div className="flex items-center justify-between">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={`count-${filteredEventCount}-${isFiltered}`}
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0, transition: { duration: 0.25, ease: [0.25, 0.46, 0.45, 0.94] } }}
                  exit={{ opacity: 0, y: 6, transition: { duration: 0.15 } }}
                  className="flex items-center gap-2"
                >
                  <Tooltip delayDuration={200}>
                    <TooltipTrigger asChild>
                      <span
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-semibold border cursor-default select-none ${
                          isFiltered
                            ? "bg-primary/15 border-primary/30 text-primary"
                            : "bg-white/6 border-white/10 text-white/60"
                        }`}
                      >
                        <motion.span
                          key={filteredEventCount}
                          initial={{ scale: 1.35, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1, transition: { duration: 0.22, ease: "backOut" } }}
                          className="tabular-nums"
                        >
                          {filteredEventCount}
                        </motion.span>
                        {language === "ar"
                          ? filteredEventCount === 1 ? "فعالية" : "فعاليات"
                          : filteredEventCount === 1 ? "event" : "events"}
                        {isFiltered && totalEventCount > 0 && (
                          <span className="text-white/40 font-normal text-xs">
                            {language === "ar" ? `من ${totalEventCount}` : `of ${totalEventCount}`}
                          </span>
                        )}
                      </span>
                    </TooltipTrigger>
                    <TooltipContent
                      side="bottom"
                      sideOffset={8}
                      className="bg-[#1A1A26] border border-white/12 text-white rounded-xl px-0 py-0 shadow-2xl overflow-hidden max-w-xs"
                    >
                      {isFiltered ? (
                        <div className="px-4 py-3 space-y-2.5">
                          {/* Header */}
                          <p className="text-[11px] font-semibold uppercase tracking-wider text-white/40">
                            {language === "ar" ? "الفلاتر النشطة" : "Active Filters"}
                          </p>
                          {/* Date range row */}
                          {dateRange?.from && (
                            <div className="flex items-start gap-2">
                              <CalendarIcon className="w-3.5 h-3.5 text-primary mt-0.5 shrink-0" />
                              <div>
                                <p className="text-[11px] text-white/50 font-medium">
                                  {language === "ar" ? "نطاق التاريخ" : "Date range"}
                                </p>
                                <p className="text-xs text-white font-semibold">
                                  {dateRangeLabel}
                                </p>
                              </div>
                            </div>
                          )}
                          {/* Categories row */}
                          {activeCategories.size > 0 && (
                            <div className="flex items-start gap-2">
                              <Filter className="w-3.5 h-3.5 text-primary mt-0.5 shrink-0" />
                              <div>
                                <p className="text-[11px] text-white/50 font-medium">
                                  {language === "ar" ? "الفئات" : "Categories"}
                                </p>
                                <div className="flex flex-wrap gap-1 mt-0.5">
                                  {Array.from(activeCategories).map((cat) => (
                                    <span
                                      key={cat}
                                      className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-white/10 text-[11px] text-white font-medium"
                                    >
                                      <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${CATEGORY_COLORS[cat] ?? "bg-primary"}`} />
                                      {cat}
                                    </span>
                                  ))}
                                </div>
                              </div>
                            </div>
                          )}
                          {/* Divider + result summary */}
                          <div className="border-t border-white/8 pt-2">
                            <p className="text-[11px] text-white/40">
                              {language === "ar"
                                ? `${filteredEventCount} فعالية تطابق هذه الفلاتر`
                                : `${filteredEventCount} ${filteredEventCount === 1 ? "event" : "events"} match these filters`}
                            </p>
                          </div>
                        </div>
                      ) : (
                        <div className="px-4 py-3">
                          <p className="text-xs text-white/60">
                            {language === "ar"
                              ? `${totalEventCount} فعالية هذا الشهر — استخدم الفلاتر أدناه لتضييق النتائج`
                              : `${totalEventCount} ${totalEventCount === 1 ? "event" : "events"} this month — use the filters below to narrow results`}
                          </p>
                        </div>
                      )}
                    </TooltipContent>
                  </Tooltip>
                  {isFiltered && (
                    <motion.span
                      initial={{ opacity: 0, x: -4 }}
                      animate={{ opacity: 1, x: 0, transition: { duration: 0.2, delay: 0.1 } }}
                      exit={{ opacity: 0 }}
                      className="text-xs text-white/35"
                    >
                      {language === "ar" ? "تطابق الفلاتر المحددة" : "match your filters"}
                    </motion.span>
                  )}
                </motion.div>
              </AnimatePresence>

              {isFiltered && (
                <motion.button
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  onClick={clearAllFilters}
                  className="text-xs text-white/40 hover:text-primary transition-colors font-medium"
                >
                  {language === "ar" ? "عرض الكل" : "Show all"}
                </motion.button>
              )}
            </div>

            {/* Active filter summary bar — animates in/out */}
            <AnimatePresence initial={false}>
              {hasActiveFilters && (
                <motion.div
                  key="filter-bar"
                  variants={filterBarVariants}
                  initial="hidden"
                  animate="visible"
                  exit="exit"
                  className="overflow-hidden"
                >
                  <div className="flex flex-wrap items-center gap-2 px-4 py-3 rounded-xl bg-primary/10 border border-primary/20">
                    <Filter className="w-3.5 h-3.5 text-primary shrink-0" />
                    <span className="text-xs text-primary font-semibold uppercase tracking-wider">
                      {language === "ar" ? "الفلاتر النشطة" : "Active Filters"}
                    </span>

                    <AnimatePresence initial={false}>
                      {dateRange?.from && (
                        <motion.span
                          key="date-chip"
                          variants={chipVariants}
                          initial="hidden"
                          animate="visible"
                          exit="exit"
                          className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-primary/20 border border-primary/30 text-xs text-white font-medium"
                        >
                          <CalendarIcon className="w-3 h-3 text-primary" />
                          {dateRangeLabel}
                          <button
                            onClick={clearDateRange}
                            className="ml-0.5 hover:text-primary transition-colors"
                            aria-label="Clear date range"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </motion.span>
                      )}
                    </AnimatePresence>

                    <AnimatePresence initial={false}>
                      {activeCategories.size > 0 && (
                        <motion.span
                          key="cat-chip"
                          variants={chipVariants}
                          initial="hidden"
                          animate="visible"
                          exit="exit"
                          className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/10 border border-white/20 text-xs text-white font-medium"
                        >
                          {activeCategories.size}{" "}
                          {language === "ar" ? "فئة" : activeCategories.size === 1 ? "category" : "categories"}
                          <button
                            onClick={clearCategoryFilter}
                            className="ml-0.5 hover:text-primary transition-colors"
                            aria-label="Clear categories"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </motion.span>
                      )}
                    </AnimatePresence>

                    <button
                      onClick={clearAllFilters}
                      className="ms-auto text-xs text-primary/80 hover:text-primary transition-colors font-medium"
                    >
                      {language === "ar" ? "مسح الكل" : "Clear All"}
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Date Range Picker row */}
            <div className="pt-4 border-t border-white/8">
              <div className="flex items-center justify-between mb-3">
                <p className="text-xs text-white/40 uppercase tracking-widest font-semibold">
                  {t.cal_filter_date_range}
                </p>
                {dateRange?.from && (
                  <button
                    onClick={clearDateRange}
                    className="text-xs text-primary hover:text-primary/80 transition-colors font-medium"
                  >
                    {t.cal_clear_dates}
                  </button>
                )}
              </div>
              <Popover open={datePickerOpen} onOpenChange={setDatePickerOpen}>
                <PopoverTrigger asChild>
                  <button
                    className={`flex items-center gap-2 px-4 py-2.5 rounded-xl border text-sm font-medium transition-all w-full sm:w-auto ${
                      dateRange?.from
                        ? "bg-primary/15 border-primary/40 text-white"
                        : "bg-white/4 border-white/10 text-white/50 hover:text-white/80 hover:bg-white/8 hover:border-white/20"
                    }`}
                    aria-label={t.cal_filter_date_range}
                  >
                    <CalendarIcon className={`w-4 h-4 shrink-0 ${dateRange?.from ? "text-primary" : "text-white/40"}`} />
                    <span className="truncate">{dateRangeLabel}</span>
                    {dateRange?.from && (
                      <X
                        className="w-3.5 h-3.5 ms-auto text-white/50 hover:text-white shrink-0"
                        onClick={(e) => { e.stopPropagation(); clearDateRange(); }}
                      />
                    )}
                  </button>
                </PopoverTrigger>
                <PopoverContent
                  className="w-auto p-0 bg-[#1A1A26] border border-white/10 shadow-2xl rounded-2xl overflow-hidden"
                  align={isRTL ? "end" : "start"}
                  sideOffset={8}
                >
                  <div className="px-4 pt-4 pb-2 border-b border-white/8">
                    <p className="text-sm font-semibold text-white">{t.cal_filter_date_range}</p>
                    <p className="text-xs text-white/40 mt-0.5">
                      {language === "ar"
                        ? "انقر لتحديد تاريخ البدء، ثم تاريخ الانتهاء"
                        : "Click a start date, then an end date"}
                    </p>
                  </div>
                  <DayPicker
                    mode="range"
                    selected={dateRange}
                    onSelect={setDateRange}
                    numberOfMonths={1}
                    showOutsideDays={false}
                    classNames={{
                      root: "p-4",
                      months: "flex gap-4",
                      month: "flex flex-col gap-3",
                      month_caption: "flex items-center justify-center h-8 relative",
                      caption_label: "text-sm font-semibold text-white",
                      nav: "flex items-center gap-1 absolute top-0 inset-x-0 justify-between",
                      button_previous: "p-1.5 rounded-lg hover:bg-white/8 text-white/50 hover:text-white transition-colors",
                      button_next: "p-1.5 rounded-lg hover:bg-white/8 text-white/50 hover:text-white transition-colors",
                      weekdays: "flex",
                      weekday: "flex-1 text-center text-xs font-medium text-white/30 py-1",
                      weeks: "mt-1",
                      week: "flex",
                      day: "flex-1 aspect-square relative",
                      day_button: "w-full h-full flex items-center justify-center text-sm rounded-lg text-white/70 hover:bg-white/8 hover:text-white transition-all",
                      today: "font-bold text-primary",
                      selected: "bg-primary/20 text-white",
                      range_start: "bg-primary! rounded-l-lg text-white! font-semibold",
                      range_end: "bg-primary! rounded-r-lg text-white! font-semibold",
                      range_middle: "bg-primary/15 rounded-none text-white",
                      outside: "opacity-30 pointer-events-none",
                      disabled: "opacity-20 pointer-events-none",
                      hidden: "invisible",
                    }}
                  />
                  <div className="px-4 pb-4 pt-2 border-t border-white/8 flex items-center justify-between gap-3">
                    <button
                      onClick={clearDateRange}
                      className="text-xs text-white/50 hover:text-white transition-colors font-medium"
                    >
                      {t.cal_clear_dates}
                    </button>
                    <button
                      onClick={() => setDatePickerOpen(false)}
                      className="px-4 py-1.5 rounded-lg bg-primary text-[#0B0B0F] text-xs font-semibold hover:bg-primary/90 transition-colors"
                    >
                      {t.cal_apply_dates}
                    </button>
                  </div>
                </PopoverContent>
              </Popover>
            </div>

            {/* Category colour legend (interactive filter) */}
            <div className="pt-4 border-t border-white/8">
              <div className="flex items-center justify-between mb-3">
                <p className="text-xs text-white/40 uppercase tracking-widest font-semibold">
                  {language === "ar" ? "تصفية حسب الفئة" : "Filter by Category"}
                </p>
                {activeCategories.size > 0 && (
                  <button
                    onClick={clearCategoryFilter}
                    className="text-xs text-primary hover:text-primary/80 transition-colors font-medium"
                  >
                    {language === "ar" ? "مسح الكل" : "Clear All"}
                  </button>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                {Object.entries(CATEGORY_COLORS).map(([cat, bg]) => {
                  const isActive = activeCategories.has(cat);
                  return (
                    <motion.button
                      key={cat}
                      onClick={() => toggleCategory(cat)}
                      aria-pressed={isActive}
                      whileTap={{ scale: 0.93 }}
                      animate={{
                        backgroundColor: isActive ? "rgba(255,255,255,0.15)" : "rgba(255,255,255,0.04)",
                        borderColor: isActive ? "rgba(255,255,255,0.30)" : "rgba(255,255,255,0.08)",
                      }}
                      transition={{ duration: 0.18 }}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border ${
                        isActive ? "text-white shadow-sm" : "text-white/50 hover:text-white/80"
                      }`}
                      title={cat}
                    >
                      <span className={`w-2 h-2 rounded-full shrink-0 ${bg} ${isActive ? "opacity-100" : "opacity-70"}`} />
                      {cat}
                    </motion.button>
                  );
                })}
              </div>
              <AnimatePresence initial={false}>
                {activeCategories.size > 0 && (
                  <motion.p
                    key="cat-count"
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.2 }}
                    className="mt-2 text-xs text-white/30"
                  >
                    {language === "ar"
                      ? `عرض ${activeCategories.size} فئة مختارة`
                      : `Showing ${activeCategories.size} selected categor${activeCategories.size === 1 ? "y" : "ies"}`
                    }
                  </motion.p>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* Selected day events — staggered card entrance with skeleton loading */}
          <AnimatePresence mode="wait" initial={false}>
            {selectedDay && (
              <motion.div
                key={`day-${selectedDay}-${gridAnimKey}`}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0, transition: { duration: 0.3, ease: [0.25, 0.46, 0.45, 0.94] } }}
                exit={{ opacity: 0, y: -8, transition: { duration: 0.18 } }}
                className="mt-6"
              >
                {/* Day heading — skeleton while initial data loads */}
                {monthDataLoading ? (
                  <Skeleton className="h-7 w-48 mb-4 bg-white/8 rounded-lg" />
                ) : (
                  <h3 className="text-lg font-bold text-white mb-4">
                    {new Date(year, month, selectedDay).toLocaleDateString(locale, { weekday: "long", day: "numeric", month: "long" })}
                  </h3>
                )}

                {/* Event cards or skeleton grid */}
                <AnimatePresence mode="wait" initial={false}>
                  {(monthDataLoading || isTransitioning) ? (
                    /* Skeleton grid — 2-4 placeholder cards */
                    <motion.div
                      key="skeleton"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1, transition: { duration: 0.15 } }}
                      exit={{ opacity: 0, transition: { duration: 0.2 } }}
                      className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5"
                    >
                      {Array.from({ length: 3 }).map((_, i) => (
                        <div key={i} className="rounded-2xl overflow-hidden bg-white/4 border border-white/8">
                          {/* Image placeholder */}
                          <Skeleton className="h-44 w-full bg-white/8 rounded-none" />
                          <div className="p-4 space-y-2.5">
                            {/* Category chip */}
                            <Skeleton className="h-4 w-16 bg-white/8 rounded-full" />
                            {/* Title */}
                            <Skeleton className="h-5 w-full bg-white/8 rounded-md" />
                            <Skeleton className="h-5 w-3/4 bg-white/8 rounded-md" />
                            {/* Date + venue */}
                            <Skeleton className="h-4 w-28 bg-white/6 rounded-md" />
                            <Skeleton className="h-4 w-20 bg-white/6 rounded-md" />
                            {/* Price */}
                            <div className="flex items-center justify-between pt-1">
                              <Skeleton className="h-5 w-20 bg-white/8 rounded-md" />
                              <Skeleton className="h-8 w-24 bg-primary/20 rounded-full" />
                            </div>
                          </div>
                        </div>
                      ))}
                    </motion.div>
                  ) : selectedEvents.length > 0 ? (
                    /* Real event cards */
                    <motion.div
                      key="events"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1, transition: { duration: 0.25 } }}
                      exit={{ opacity: 0, transition: { duration: 0.15 } }}
                      className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5"
                    >
                      {selectedEvents.map((ev: any, i: number) => (
                        <motion.div
                          key={ev.id}
                          custom={i}
                          variants={cardVariants}
                          initial="hidden"
                          animate="visible"
                          exit="exit"
                        >
                          <EventCard event={ev} />
                        </motion.div>
                      ))}
                    </motion.div>
                  ) : (
                    /* Empty state */
                    <motion.p
                      key="empty"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1, transition: { duration: 0.2 } }}
                      className="text-white/50 text-sm py-8 text-center"
                    >
                      {t.cal_no_events}
                    </motion.p>
                  )}
                </AnimatePresence>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* ─── Week tabs ───────────────────────────────────────────────────────── */}
        <div className="container pb-4">
          <div className="flex gap-3">
            <Link
              href="/calendar"
              className="px-5 py-2 rounded-full bg-primary/15 border border-primary/30 text-primary text-sm font-semibold"
            >
              {t.cal_this_week}
            </Link>
            <Link
              href="/calendar"
              className="px-5 py-2 rounded-full bg-white/5 border border-white/10 text-white/60 text-sm font-semibold hover:text-white transition-colors"
            >
              {t.cal_this_month}
            </Link>
          </div>
        </div>
      </div>

      {/* ─── HIGHLIGHTED EVENTS THIS WEEK ────────────────────────────────────── */}
      <RecommendationRow
        title={t.cal_highlighted}
        subtitle={t.cal_highlighted_subtitle}
        icon={Sparkles}
        iconColor="text-primary"
        tagVariant="default"
        events={weekEvents}
        isLoading={weekLoading}
        viewAllHref="/events?date=weekend"
        viewAllLabel={t.home_view_all}
        cols="4"
      />

      {/* ─── HIGHLIGHTED EVENTS THIS MONTH ───────────────────────────────────── */}
      <div className="bg-[#14141C]/30">
        <RecommendationRow
          title={t.rec_highlighted_month}
          subtitle={t.rec_highlighted_month_subtitle}
          icon={Flame}
          iconColor="text-orange-400"
          tagVariant="fire"
          events={monthEvents}
          isLoading={monthLoading}
          viewAllHref="/events?date=month"
          viewAllLabel={t.home_view_all}
          cols="4"
        />
      </div>

      <Footer />
      <WhatsAppButton variant="floating" />
    </div>
  );
}
