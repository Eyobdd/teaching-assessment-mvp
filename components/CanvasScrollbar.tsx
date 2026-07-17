"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
  type RefObject,
} from "react";

interface Props {
  viewportRef: RefObject<HTMLDivElement | null>;
  contentKey: string;
}

interface ScrollMetrics {
  scrollTop: number;
  scrollHeight: number;
  clientHeight: number;
}

const EMPTY_METRICS: ScrollMetrics = {
  scrollTop: 0,
  scrollHeight: 0,
  clientHeight: 0,
};

export function CanvasScrollbar({ viewportRef, contentKey }: Props) {
  const trackRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ pointerY: number; scrollTop: number } | null>(null);
  const [metrics, setMetrics] = useState(EMPTY_METRICS);

  const measure = useCallback(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    setMetrics({
      scrollTop: viewport.scrollTop,
      scrollHeight: viewport.scrollHeight,
      clientHeight: viewport.clientHeight,
    });
  }, [viewportRef]);

  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;

    const observer = new ResizeObserver(measure);
    observer.observe(viewport);
    if (viewport.firstElementChild) {
      observer.observe(viewport.firstElementChild);
    }
    viewport.addEventListener("scroll", measure, { passive: true });
    window.addEventListener("resize", measure);
    const frame = requestAnimationFrame(measure);

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      viewport.removeEventListener("scroll", measure);
      window.removeEventListener("resize", measure);
    };
  }, [contentKey, measure, viewportRef]);

  const trackHeight = metrics.clientHeight * 0.5;
  const maxScroll = Math.max(0, metrics.scrollHeight - metrics.clientHeight);
  const scrollable = maxScroll > 1 && trackHeight > 0;
  const thumbHeight = scrollable
    ? Math.min(
        72,
        Math.max(
          36,
          (metrics.clientHeight / metrics.scrollHeight) * trackHeight,
        ),
      )
    : trackHeight;
  const thumbTravel = Math.max(0, trackHeight - thumbHeight);
  const thumbTop =
    scrollable && maxScroll > 0
      ? (metrics.scrollTop / maxScroll) * thumbTravel
      : 0;
  const progress = maxScroll > 0 ? metrics.scrollTop / maxScroll : 0;

  function scrollToTrackPosition(clientY: number) {
    const viewport = viewportRef.current;
    const track = trackRef.current;
    if (!viewport || !track || !scrollable) return;
    const offset = clientY - track.getBoundingClientRect().top - thumbHeight / 2;
    const ratio = Math.min(1, Math.max(0, offset / thumbTravel));
    viewport.scrollTo({ top: ratio * maxScroll, behavior: "smooth" });
  }

  function handleThumbPointerDown(event: PointerEvent<HTMLButtonElement>) {
    const viewport = viewportRef.current;
    if (!viewport || !scrollable) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = {
      pointerY: event.clientY,
      scrollTop: viewport.scrollTop,
    };
  }

  function handleThumbPointerMove(event: PointerEvent<HTMLButtonElement>) {
    const viewport = viewportRef.current;
    const drag = dragRef.current;
    if (!viewport || !drag || !scrollable || thumbTravel <= 0) return;
    const scrollDelta =
      ((event.clientY - drag.pointerY) / thumbTravel) * maxScroll;
    viewport.scrollTop = drag.scrollTop + scrollDelta;
  }

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    const viewport = viewportRef.current;
    if (!viewport) return;
    const increments: Partial<Record<string, number>> = {
      ArrowUp: -48,
      ArrowDown: 48,
      PageUp: -viewport.clientHeight * 0.8,
      PageDown: viewport.clientHeight * 0.8,
      Home: -viewport.scrollHeight,
      End: viewport.scrollHeight,
    };
    const increment = increments[event.key];
    if (increment === undefined) return;
    event.preventDefault();
    viewport.scrollBy({ top: increment, behavior: "smooth" });
  }

  return (
    <div
      ref={trackRef}
      className={`absolute left-[22px] top-1/2 z-20 hidden h-[calc(50%_-_72px)] w-px -translate-y-1/2 rounded-full bg-white/10 transition-opacity duration-200 lg:block ${
        scrollable ? "opacity-100" : "pointer-events-none opacity-0"
      }`}
      onPointerDown={(event) => {
        if (event.target === event.currentTarget) {
          scrollToTrackPosition(event.clientY);
        }
      }}
      aria-hidden={!scrollable}
    >
      <button
        type="button"
        role="scrollbar"
        aria-label="Scroll lesson canvas"
        aria-controls="lesson-canvas-viewport"
        aria-orientation="vertical"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(progress * 100)}
        tabIndex={scrollable ? 0 : -1}
        onPointerDown={handleThumbPointerDown}
        onPointerMove={handleThumbPointerMove}
        onPointerUp={(event) => {
          dragRef.current = null;
          if (event.currentTarget.hasPointerCapture(event.pointerId)) {
            event.currentTarget.releasePointerCapture(event.pointerId);
          }
        }}
        onPointerCancel={() => {
          dragRef.current = null;
        }}
        onKeyDown={handleKeyDown}
        className="group absolute -left-[7px] w-4 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal/70"
        style={{
          height: `${thumbHeight}px`,
          transform: `translateY(${thumbTop}px)`,
        }}
      >
        <span className="absolute inset-y-0 left-[5px] w-1.5 rounded-full bg-white/50 shadow-[0_2px_10px_rgba(0,0,0,0.24)] transition-colors group-hover:bg-white/75" />
      </button>
    </div>
  );
}
