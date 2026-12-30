"use client";

import Image from "next/image";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type MouseEvent,
  type PointerEvent,
} from "react";
import { useDialog } from "./ui/Dialog";
import { Icon } from "./ui/Icon";

const MAX_ZOOM = 4;
const TAP_ZOOM = 2.5;
const EASE = "cubic-bezier(0.32, 0.72, 0, 1)";

type ViewerProps = {
  images: string[];
  onClose: () => void;
  label?: string;
  altPrefix?: string;
  /** Matches the thumbnails' `data-photo="<group>:<index>"`. */
  group?: string;
};

type Point = { x: number; y: number };
type Gesture =
  | { kind: "pan"; start: Point; origin: Point }
  | { kind: "pinch"; distance: number; zoom: number; mid: Point; origin: Point }
  | { kind: "dismiss"; start: Point; t: number; dy: number };

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/**
 * Full-screen photo viewer. Swiping between photos is native scrolling, and
 * zooming, panning and swipe-to-close write to the element directly, so React
 * never re-renders while a finger is moving.
 */
export default function PhotoLightbox({
  openIndex,
  ...props
}: ViewerProps & { openIndex: number | null }) {
  if (openIndex === null) return null;
  return <Viewer startIndex={openIndex} {...props} />;
}

function Viewer({
  images,
  startIndex,
  onClose,
  label = "Photo viewer",
  altPrefix = "Photo",
  group,
}: ViewerProps & { startIndex: number }) {
  const { el, close, closing } = useDialog(onClose, flyBack);
  const [index, setIndex] = useState(() => clamp(startIndex, 0, images.length - 1));
  const [zoomed, setZoomed] = useState(false);

  const trackRef = useRef<HTMLDivElement>(null);
  const indexRef = useRef(index);
  // Where the track is heading, so quick repeated presses each count.
  const targetRef = useRef(index);
  const view = useRef({ zoom: 1, x: 0, y: 0 });
  const pointers = useRef(new Map<number, Point>());
  const gesture = useRef<Gesture | null>(null);
  const moved = useRef(false);
  const lastTap = useRef({ t: 0, x: 0, y: 0 });

  const photo = useCallback(
    (i = indexRef.current) =>
      trackRef.current?.children[i]?.firstElementChild as HTMLElement | null | undefined,
    []
  );

  /** Size of the visible picture inside its box, before zooming. */
  const pictureSize = useCallback(() => {
    const box = photo();
    if (!box) return { width: 0, height: 0 };
    const img = box.querySelector("img");
    const width = box.offsetWidth;
    const height = box.offsetHeight;
    if (!img?.naturalWidth) return { width, height };
    const fit = Math.min(width / img.naturalWidth, height / img.naturalHeight);
    return { width: img.naturalWidth * fit, height: img.naturalHeight * fit };
  }, [photo]);

  const setView = useCallback(
    (zoom: number, x: number, y: number, animate = false) => {
      const box = photo();
      const track = trackRef.current;
      if (!box || !track) return;
      const nextZoom = clamp(zoom, 1, MAX_ZOOM);
      const picture = pictureSize();
      const maxX = Math.max(0, (picture.width * nextZoom - track.clientWidth) / 2);
      const maxY = Math.max(0, (picture.height * nextZoom - track.clientHeight) / 2);
      const next = { zoom: nextZoom, x: clamp(x, -maxX, maxX), y: clamp(y, -maxY, maxY) };
      view.current = next;
      box.style.transition = animate ? `transform 0.35s ${EASE}` : "none";
      box.style.transform =
        next.zoom === 1
          ? ""
          : `translate3d(${next.x}px, ${next.y}px, 0) scale(${next.zoom})`;
      setZoomed(next.zoom > 1);
    },
    [photo, pictureSize]
  );

  /** Zooms while keeping the given screen point still. */
  const zoomAt = useCallback(
    (zoom: number, point: Point | null, animate = true) => {
      const track = trackRef.current;
      if (!track) return;
      const { zoom: from, x, y } = view.current;
      const to = clamp(zoom, 1, MAX_ZOOM);
      const rect = track.getBoundingClientRect();
      const px = point ? point.x - rect.left - rect.width / 2 : 0;
      const py = point ? point.y - rect.top - rect.height / 2 : 0;
      setView(to, px - ((px - x) * to) / from, py - ((py - y) * to) / from, animate);
    },
    [setView]
  );

  /** The thumbnail for a photo, if it is on screen behind the viewer. */
  function thumbnail(i: number) {
    const thumb = group
      ? document.querySelector<HTMLElement>(`[data-photo="${CSS.escape(group)}:${i}"]`)
      : null;
    const rect = thumb?.getBoundingClientRect();
    if (!thumb || !rect || rect.bottom < 0 || rect.top > window.innerHeight) return null;
    return { rect, img: thumb.querySelector("img") };
  }

  /** Moves the photo exactly over its thumbnail. */
  function overThumbnail(i: number): string | null {
    const thumb = thumbnail(i);
    const box = photo(i);
    if (!thumb?.img?.naturalWidth || !box) return null;
    const { naturalWidth, naturalHeight } = thumb.img;
    const fit = Math.min(box.offsetWidth / naturalWidth, box.offsetHeight / naturalHeight);
    const scale = Math.max(
      thumb.rect.width / (naturalWidth * fit),
      thumb.rect.height / (naturalHeight * fit)
    );
    const x = thumb.rect.left + thumb.rect.width / 2 - window.innerWidth / 2;
    const y = thumb.rect.top + thumb.rect.height / 2 - window.innerHeight / 2;
    return `translate3d(${x}px, ${y}px, 0) scale(${scale})`;
  }

  /** Closing returns the photo to its thumbnail. */
  function flyBack(): Animation | null {
    const box = photo();
    const to = overThumbnail(indexRef.current);
    if (!box || !to) return null;
    const options = { duration: 300, easing: EASE, fill: "forwards" } as const;
    for (const part of el.current?.querySelectorAll(".viewer-shade, .viewer-controls") ?? []) {
      part.animate({ opacity: 0 }, options);
    }
    box.animate([{ offset: 0.6, opacity: 1 }, { opacity: 0 }], { ...options, easing: "linear" });
    return box.animate({ transform: to }, options);
  }

  const goTo = useCallback(
    (target: number) => {
      const track = trackRef.current;
      const next = clamp(target, 0, images.length - 1);
      if (!track || next === targetRef.current) return;
      targetRef.current = next;
      if (view.current.zoom > 1) setView(1, 0, 0);
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      // The track can't scroll while zoomed; unlock it before moving.
      delete track.dataset.zoomed;
      track.scrollTo({
        left: next * track.clientWidth,
        behavior: reduce ? "instant" : "smooth",
      });
    },
    [images.length, setView]
  );

  // Runs after useDialog has opened the dialog, so the track has a width.
  useLayoutEffect(() => {
    const track = trackRef.current;
    if (track) track.scrollTo({ left: indexRef.current * track.clientWidth, behavior: "instant" });

    const box = photo();
    const img = thumbnail(indexRef.current)?.img;
    // The thumbnail fills in until the full photo has loaded.
    if (box && img?.currentSrc) box.style.backgroundImage = `url("${img.currentSrc}")`;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const from = overThumbnail(indexRef.current);
    const start = from
      ? { transform: from, opacity: 0.4 }
      : { transform: "scale(0.94)", opacity: 0 };
    box?.animate([start, { opacity: 1, offset: 0.25 }, { transform: "none" }], {
      duration: 420,
      easing: EASE,
    });
    // Runs once, when the viewer opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;

    let frame = 0;
    let settled = 0;
    const onScroll = () => {
      // Once the track rests (after a swipe or a press), that photo is the target.
      window.clearTimeout(settled);
      settled = window.setTimeout(() => {
        targetRef.current = indexRef.current;
      }, 150);
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const next = clamp(
          Math.round(track.scrollLeft / Math.max(1, track.clientWidth)),
          0,
          images.length - 1
        );
        if (next === indexRef.current) return;
        if (view.current.zoom > 1) setView(1, 0, 0);
        indexRef.current = next;
        setIndex(next);
      });
    };
    const onWheel = (event: WheelEvent) => {
      // Sideways trackpad swipes scroll between photos as usual.
      if (!event.ctrlKey && Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
      event.preventDefault();
      const zoom = view.current.zoom * Math.exp(-event.deltaY * (event.ctrlKey ? 0.01 : 0.0025));
      zoomAt(zoom, { x: event.clientX, y: event.clientY }, false);
    };
    // Two fingers always mean pinch, never a scroll.
    const onTouchMove = (event: TouchEvent) => {
      if (event.touches.length > 1 && event.cancelable) event.preventDefault();
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      event.preventDefault();
      goTo(targetRef.current + (event.key === "ArrowLeft" ? -1 : 1));
    };
    // Keep the same photo in place when the phone rotates.
    const resize = new ResizeObserver(() => {
      if (view.current.zoom > 1) setView(1, 0, 0);
      track.scrollTo({ left: indexRef.current * track.clientWidth, behavior: "instant" });
    });

    track.addEventListener("scroll", onScroll, { passive: true });
    track.addEventListener("wheel", onWheel, { passive: false });
    track.addEventListener("touchmove", onTouchMove, { passive: false });
    window.addEventListener("keydown", onKey);
    resize.observe(track);
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(settled);
      track.removeEventListener("scroll", onScroll);
      track.removeEventListener("wheel", onWheel);
      track.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("keydown", onKey);
      resize.disconnect();
    };
  }, [images.length, goTo, setView, zoomAt]);

  function startPinch() {
    const [a, b] = [...pointers.current.values()];
    const { zoom, x, y } = view.current;
    gesture.current = {
      kind: "pinch",
      distance: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)),
      zoom,
      mid: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
      origin: { x, y },
    };
  }

  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    if (closing.current || (event.pointerType === "mouse" && event.button !== 0)) return;
    if (pointers.current.size >= 2) return;
    // A finger takes over from any button or key press still in progress.
    targetRef.current = indexRef.current;
    const point = { x: event.clientX, y: event.clientY };
    pointers.current.set(event.pointerId, point);
    if (pointers.current.size === 2) {
      resetDismiss();
      moved.current = true;
      startPinch();
      return;
    }
    moved.current = false;
    if (view.current.zoom > 1) {
      event.currentTarget.setPointerCapture(event.pointerId);
      gesture.current = {
        kind: "pan",
        start: point,
        origin: { x: view.current.x, y: view.current.y },
      };
    } else if (event.pointerType !== "mouse") {
      gesture.current = { kind: "dismiss", start: point, t: event.timeStamp, dy: 0 };
    }
  }

  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    const current = gesture.current;
    if (!pointers.current.has(event.pointerId) || !current) return;
    const point = { x: event.clientX, y: event.clientY };
    pointers.current.set(event.pointerId, point);

    if (current.kind === "pinch") {
      const [a, b] = [...pointers.current.values()];
      if (!b) return;
      const track = event.currentTarget.getBoundingClientRect();
      const zoom = clamp(
        (current.zoom * Math.hypot(a.x - b.x, a.y - b.y)) / current.distance,
        1,
        MAX_ZOOM
      );
      const cx = track.left + track.width / 2;
      const cy = track.top + track.height / 2;
      const ratio = zoom / current.zoom;
      setView(
        zoom,
        (a.x + b.x) / 2 - cx - (current.mid.x - cx - current.origin.x) * ratio,
        (a.y + b.y) / 2 - cy - (current.mid.y - cy - current.origin.y) * ratio
      );
      return;
    }

    const dx = point.x - current.start.x;
    const dy = point.y - current.start.y;
    if (Math.abs(dx) > 6 || Math.abs(dy) > 6) moved.current = true;

    if (current.kind === "pan") {
      setView(view.current.zoom, current.origin.x + dx, current.origin.y + dy);
      return;
    }
    if (dy < 8 && current.dy === 0) return;
    const box = photo();
    if (!box) return;
    current.dy = Math.max(0, dy);
    box.style.transition = "none";
    box.style.transform = `translate3d(0, ${current.dy}px, 0) scale(${1 - Math.min(current.dy, 300) / 1500})`;
  }

  function resetDismiss() {
    const current = gesture.current;
    const box = photo();
    if (current?.kind !== "dismiss" || current.dy === 0 || !box) return;
    box.style.transition = `transform 0.35s ${EASE}`;
    box.style.transform = "";
  }

  function onPointerEnd(event: PointerEvent<HTMLDivElement>) {
    if (!pointers.current.delete(event.pointerId)) return;
    const current = gesture.current;

    if (current?.kind === "pinch") {
      const [rest] = [...pointers.current.values()];
      // Carry on panning with the finger that is still down.
      gesture.current =
        rest && view.current.zoom > 1
          ? { kind: "pan", start: rest, origin: { x: view.current.x, y: view.current.y } }
          : null;
      return;
    }

    if (current?.kind === "dismiss" && event.type === "pointerup") {
      const speed = current.dy / Math.max(1, event.timeStamp - current.t);
      if (current.dy > 110 || (current.dy > 30 && speed > 0.5)) {
        gesture.current = null;
        close();
        return;
      }
    }
    resetDismiss();
    gesture.current = null;
  }

  function onClick(event: MouseEvent<HTMLDivElement>) {
    if (moved.current || closing.current) return;
    const { clientX: x, clientY: y, timeStamp: t } = event;
    const last = lastTap.current;
    if (t - last.t < 300 && Math.hypot(x - last.x, y - last.y) < 30) {
      lastTap.current = { t: 0, x: 0, y: 0 };
      zoomAt(view.current.zoom > 1 ? 1 : TAP_ZOOM, { x, y });
      return;
    }
    lastTap.current = { t, x, y };
  }

  return (
    <dialog
      ref={el}
      className="viewer"
      aria-label={label}
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
    >
      <div className="viewer-shade" />
      <div
        ref={trackRef}
        className="viewer-track"
        data-zoomed={zoomed ? "" : undefined}
        onClick={onClick}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
      >
        {images.map((src, i) => (
          <div key={`${src}-${i}`} className="viewer-slide">
            <div className="relative h-full w-full bg-contain bg-center bg-no-repeat">
              {/* Only the current photo and its neighbours are kept in memory. */}
              {Math.abs(i - index) <= 1 && (
                <Image
                  src={src}
                  alt={`${altPrefix} — photo ${i + 1}`}
                  fill
                  sizes="(max-width: 1023px) 100vw, 1080px"
                  loading="eager"
                  draggable={false}
                  className="select-none object-contain"
                />
              )}
            </div>
          </div>
        ))}
      </div>

      <div className="viewer-controls">
        <button
          type="button"
          data-autofocus
          onClick={close}
          aria-label="Close photo viewer"
          className="viewer-button press absolute right-4 top-[max(16px,env(safe-area-inset-top))]"
        >
          <Icon name="close" className="size-5" strokeWidth={2.4} />
        </button>

        {images.length > 1 && (
          <>
            <p
              aria-live="polite"
              className="viewer-button pointer-events-none absolute left-4 top-[max(16px,env(safe-area-inset-top))] px-4 text-[15px] font-semibold tabular-nums"
            >
              {index + 1} / {images.length}
            </p>
            <button
              type="button"
              onClick={() => goTo(targetRef.current - 1)}
              disabled={index === 0}
              aria-label="Previous photo"
              className="viewer-button press absolute left-4 top-1/2 -mt-[22px] hidden disabled:opacity-30 sm:flex"
            >
              <Icon name="left" className="size-5" strokeWidth={2.4} />
            </button>
            <button
              type="button"
              onClick={() => goTo(targetRef.current + 1)}
              disabled={index === images.length - 1}
              aria-label="Next photo"
              className="viewer-button press absolute right-4 top-1/2 -mt-[22px] hidden disabled:opacity-30 sm:flex"
            >
              <Icon name="right" className="size-5" strokeWidth={2.4} />
            </button>
          </>
        )}

        <div className="absolute inset-x-0 bottom-[max(18px,env(safe-area-inset-bottom))] mx-auto flex w-fit gap-2">
          <button
            type="button"
            onClick={() => zoomAt(view.current.zoom - 0.75, null)}
            disabled={!zoomed}
            aria-label="Zoom out"
            className="viewer-button press disabled:opacity-40"
          >
            <Icon name="minus" className="size-5" strokeWidth={2.4} />
          </button>
          <button
            type="button"
            onClick={() => zoomAt(view.current.zoom + 0.75, null)}
            aria-label="Zoom in"
            className="viewer-button press"
          >
            <Icon name="plus" className="size-5" strokeWidth={2.4} />
          </button>
        </div>
      </div>
    </dialog>
  );
}
