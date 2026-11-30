import { useRef, useCallback, useEffect } from "react";

interface DragScrollOptions {
  /**
   * Pixels the pointer must move before a drag is registered (prevents
   * accidental drags on taps). Default: 5
   */
  threshold?: number;
  /**
   * Multiplier applied to the raw pointer delta. Values > 1 feel faster.
   * Default: 1.5
   */
  speed?: number;
}

interface DragScrollResult {
  /** Attach this ref to the scrollable container element. */
  scrollRef: React.RefObject<HTMLDivElement | null>;
  /**
   * Attach to the container's onClickCapture to swallow clicks that
   * immediately follow a drag gesture.
   */
  cancelClickIfDragged: (e: React.MouseEvent) => void;
}

/**
 * Enables mouse/pointer drag-to-scroll on a horizontally scrollable container.
 *
 * - Touch events are left entirely to the browser for native momentum scrolling.
 * - Sets `data-dragging="true"` on the element while dragging so CSS can switch
 *   the cursor: `[data-dragging="true"] { cursor: grabbing !important; }`
 * - Suppresses the click event that fires immediately after a drag release so
 *   child links/buttons are not accidentally activated.
 *
 * Usage:
 *   const { scrollRef, cancelClickIfDragged } = useDragScroll();
 *   <div ref={scrollRef} onClickCapture={cancelClickIfDragged} ...>
 */
export function useDragScroll({
  threshold = 5,
  speed = 1.5,
}: DragScrollOptions = {}): DragScrollResult {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const isDragging = useRef(false);
  const hasDragged = useRef(false);
  const startX = useRef(0);
  const startScrollLeft = useRef(0);

  const setDraggingAttr = (el: HTMLDivElement, value: boolean) => {
    if (value) {
      el.setAttribute("data-dragging", "true");
    } else {
      el.removeAttribute("data-dragging");
    }
  };

  const onPointerDown = useCallback(
    (e: PointerEvent) => {
      // Leave touch events to the browser for native momentum scrolling
      if (e.pointerType === "touch") return;
      const el = scrollRef.current;
      if (!el) return;

      isDragging.current = true;
      hasDragged.current = false;
      startX.current = e.clientX;
      startScrollLeft.current = el.scrollLeft;

      // Capture pointer so move/up fire even if cursor leaves the element
      el.setPointerCapture(e.pointerId);
      document.body.style.userSelect = "none";
    },
    []
  );

  const onPointerMove = useCallback(
    (e: PointerEvent) => {
      if (!isDragging.current) return;
      if (e.pointerType === "touch") return;
      const el = scrollRef.current;
      if (!el) return;

      const delta = e.clientX - startX.current;

      if (!hasDragged.current) {
        if (Math.abs(delta) < threshold) return;
        hasDragged.current = true;
        setDraggingAttr(el, true);
      }

      // Prevent text-selection and link-drag browser defaults during drag
      e.preventDefault();

      el.scrollLeft = startScrollLeft.current - delta * speed;
    },
    [threshold, speed]
  );

  const onPointerUp = useCallback((_e: PointerEvent) => {
    if (!isDragging.current) return;
    isDragging.current = false;
    const el = scrollRef.current;
    if (el) setDraggingAttr(el, false);
    document.body.style.userSelect = "";
  }, []);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;

    el.addEventListener("pointerdown", onPointerDown);
    el.addEventListener("pointermove", onPointerMove, { passive: false });
    el.addEventListener("pointerup", onPointerUp);
    el.addEventListener("pointercancel", onPointerUp);

    return () => {
      el.removeEventListener("pointerdown", onPointerDown);
      el.removeEventListener("pointermove", onPointerMove);
      el.removeEventListener("pointerup", onPointerUp);
      el.removeEventListener("pointercancel", onPointerUp);
      document.body.style.userSelect = "";
    };
  }, [onPointerDown, onPointerMove, onPointerUp]);

  /** Swallow the click event that fires immediately after a drag release. */
  const cancelClickIfDragged = useCallback((e: React.MouseEvent) => {
    if (hasDragged.current) {
      e.preventDefault();
      e.stopPropagation();
      hasDragged.current = false;
    }
  }, []);

  return { scrollRef, cancelClickIfDragged };
}
