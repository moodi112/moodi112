/**
 * ScrollRail
 * A horizontal scroll container with:
 *  - Drag-to-scroll (mouse/pointer, not touch — touch uses native momentum)
 *  - Left / right arrow buttons that auto-hide at the scroll edges
 *  - Full RTL support: arrows flip position, icon, and scroll direction in Arabic mode
 *  - Arrows are hidden on touch devices (hidden sm:flex)
 *  - Click suppression after a drag so child links are not accidentally activated
 *
 * RTL note: In RTL mode browsers set scrollLeft to 0 at the right edge and go
 * negative as the user scrolls toward the left. We normalise this with
 * Math.abs(scrollLeft) so the edge-detection logic stays identical.
 */
import { useCallback, useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useDragScroll } from "@/hooks/useDragScroll";
import { useLanguage } from "@/contexts/LanguageContext";

interface ScrollRailProps {
  children: React.ReactNode;
  /** Extra classes applied to the scroll track (e.g. gap, padding, snap) */
  className?: string;
  /** Pixels to scroll per arrow click. Default: 320 */
  scrollStep?: number;
}

export default function ScrollRail({
  children,
  className = "",
  scrollStep = 320,
}: ScrollRailProps) {
  const { isRTL } = useLanguage();
  const { scrollRef, cancelClickIfDragged } = useDragScroll({ speed: 1.5 });
  const [canScrollStart, setCanScrollStart] = useState(false); // "start" edge (left in LTR, right in RTL)
  const [canScrollEnd, setCanScrollEnd] = useState(false);   // "end" edge   (right in LTR, left in RTL)

  /**
   * Normalise scrollLeft across LTR and RTL browsers.
   * LTR: scrollLeft ≥ 0, grows rightward.
   * RTL: scrollLeft ≤ 0 (Chrome/Edge) or ≥ 0 (Firefox), grows leftward.
   * We always return a positive value representing distance from the start edge.
   */
  const getScrollPos = (el: HTMLElement) => Math.abs(el.scrollLeft);

  const updateArrows = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const pos = getScrollPos(el);
    const maxScroll = el.scrollWidth - el.clientWidth;
    setCanScrollStart(pos > 4);
    setCanScrollEnd(pos < maxScroll - 4);
  }, [scrollRef]);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    // Use rAF so the browser has painted and scrollWidth reflects actual content
    const raf = requestAnimationFrame(updateArrows);
    el.addEventListener("scroll", updateArrows, { passive: true });
    const ro = new ResizeObserver(updateArrows);
    ro.observe(el);
    return () => {
      cancelAnimationFrame(raf);
      el.removeEventListener("scroll", updateArrows);
      ro.disconnect();
    };
  }, [scrollRef, updateArrows]);

  /**
   * Scroll toward the "start" or "end" of the content.
   * In LTR: start = left (negative scrollLeft delta), end = right (positive).
   * In RTL: start = right (positive scrollLeft delta), end = left (negative).
   */
  const scrollToward = (toward: "start" | "end") => {
    const el = scrollRef.current;
    if (!el) return;
    const delta = toward === "start" ? -scrollStep : scrollStep;
    // In RTL, scrollLeft is negative in Chrome/Edge, so we negate the delta.
    el.scrollBy({ left: isRTL ? -delta : delta, behavior: "smooth" });
  };

  // In LTR: "start" button is on the left, "end" button is on the right.
  // In RTL: "start" button is on the right, "end" button is on the left.
  const startBtnPos = isRTL ? "right-0" : "left-0";
  const endBtnPos   = isRTL ? "left-0"  : "right-0";
  const StartIcon   = isRTL ? ChevronRight : ChevronLeft;
  const EndIcon     = isRTL ? ChevronLeft  : ChevronRight;

  const arrowBase = [
    "pointer-events-none hidden sm:flex",
    "absolute top-1/2 -translate-y-1/2 z-10",
    "items-center justify-center",
    "w-10 h-10 rounded-full",
    "bg-black/60 backdrop-blur-sm border border-white/10",
    "text-white shadow-lg",
    "transition-all duration-200",
    "hover:bg-black/80 hover:scale-110 hover:border-white/20",
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40",
    "group-hover/rail:flex",
  ].join(" ");

  return (
    <div className="relative group/rail">
      {/* "Start" arrow — scrolls back toward the beginning */}
      <button
        aria-label={isRTL ? "Scroll right" : "Scroll left"}
        onClick={() => scrollToward("start")}
        className={`${arrowBase} ${startBtnPos} ${canScrollStart ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"}`}
      >
        <StartIcon className="w-5 h-5" />
      </button>

      {/* "End" arrow — scrolls forward toward the end */}
      <button
        aria-label={isRTL ? "Scroll left" : "Scroll right"}
        onClick={() => scrollToward("end")}
        className={`${arrowBase} ${endBtnPos} ${canScrollEnd ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"}`}
      >
        <EndIcon className="w-5 h-5" />
      </button>

      {/* Scroll track — dir is set explicitly so snap-scroll alignment is correct in RTL
           regardless of how deep in the DOM this component is rendered. */}
      <div
        ref={scrollRef}
        dir={isRTL ? "rtl" : "ltr"}
        onClickCapture={cancelClickIfDragged}
        className={`flex overflow-x-auto no-scrollbar drag-scroll ${className}`}
        style={{ WebkitOverflowScrolling: "touch" }}
      >
        {children}
      </div>
    </div>
  );
}
