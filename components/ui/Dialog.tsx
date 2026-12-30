"use client";

import {
  useCallback,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  type PointerEvent,
  type ReactNode,
  type Ref,
} from "react";
import { Icon } from "./Icon";

export type SheetHandle = { close: () => void };

const EASE = "cubic-bezier(0.32, 0.72, 0, 1)";
const isPhone = () => window.matchMedia("(max-width: 639px)").matches;

// Counts open dialogs, so closing the top one of a stack doesn't re-enable
// background scrolling early.
let openCount = 0;
function lockScroll() {
  if (++openCount === 1) document.documentElement.style.overflow = "hidden";
  return () => {
    if (--openCount === 0) document.documentElement.style.overflow = "";
  };
}

/**
 * Opens a native <dialog> on mount (focus trap, Escape and top layer for free)
 * and returns a close function that plays the exit before calling `onClose`.
 */
export function useDialog(
  onClose: () => void,
  /** Plays a custom exit. Return null to use the standard one. */
  customExit?: () => Animation | null
) {
  const el = useRef<HTMLDialogElement>(null);
  const closing = useRef(false);
  const onCloseRef = useRef(onClose);
  const customExitRef = useRef(customExit);
  useEffect(() => {
    onCloseRef.current = onClose;
    customExitRef.current = customExit;
  });

  useLayoutEffect(() => {
    const dialog = el.current;
    if (!dialog) return;
    if (!dialog.open) dialog.showModal();
    // showModal() focuses the first control, and React doesn't render the
    // autofocus attribute, so the wanted target is focused here.
    dialog.querySelector<HTMLElement>("[data-autofocus]")?.focus({ preventScroll: true });
    const unlock = lockScroll();
    return () => {
      unlock();
      dialog.close();
    };
  }, []);

  const close = useCallback(() => {
    const dialog = el.current;
    if (!dialog || closing.current) return;
    closing.current = true;
    dialog.dataset.closing = "";
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const slideDown = dialog.classList.contains("sheet") && isPhone();
    const exit =
      (reduce ? null : customExitRef.current?.()) ??
      dialog.animate(
        slideDown
          ? { transform: "translate3d(0, 100%, 0)" }
          : { transform: "scale(0.96)", opacity: 0 },
        { duration: reduce ? 1 : 240, easing: EASE, fill: "forwards" }
      );
    // Browsers may pause animations in the background; never wait forever.
    void Promise.race([
      exit.finished.catch(() => {}),
      new Promise((resolve) => setTimeout(resolve, 400)),
    ]).then(() => onCloseRef.current());
  }, []);

  return { el, close, closing };
}

/**
 * Bottom sheet on phones, centred panel on larger screens. Mount it to open.
 * Dragging writes to the element directly, so React never re-renders during a
 * gesture. Return false from `canClose` to keep the sheet open.
 */
export function Sheet({
  title,
  onClose,
  canClose,
  children,
  ref,
}: {
  title: string;
  onClose: () => void;
  canClose?: () => boolean;
  children: ReactNode;
  ref?: Ref<SheetHandle>;
}) {
  const { el, close, closing } = useDialog(onClose);
  useImperativeHandle(ref, () => ({ close }), [close]);

  const drag = useRef<{ panel: HTMLElement; y: number; t: number; dy: number } | null>(null);

  function settle(panel: HTMLElement) {
    panel.style.transition = `transform 0.4s ${EASE}`;
    panel.style.transform = "";
  }

  function dismiss() {
    if (canClose && !canClose()) {
      if (el.current) settle(el.current);
      return;
    }
    close();
  }

  function onPointerDown(event: PointerEvent<HTMLElement>) {
    if (!isPhone() || closing.current || (event.target as Element).closest("button")) return;
    const panel = event.currentTarget.closest("dialog");
    if (!panel) return;
    drag.current = { panel, y: event.clientY, t: event.timeStamp, dy: 0 };
    event.currentTarget.setPointerCapture(event.pointerId);
    panel.style.transition = "none";
  }

  function onPointerMove(event: PointerEvent) {
    const gesture = drag.current;
    if (!gesture) return;
    gesture.dy = Math.max(0, event.clientY - gesture.y);
    gesture.panel.style.transform = `translate3d(0, ${gesture.dy}px, 0)`;
  }

  function onPointerUp(event: PointerEvent) {
    const gesture = drag.current;
    if (!gesture) return;
    drag.current = null;
    const speed = gesture.dy / Math.max(1, event.timeStamp - gesture.t);
    if (gesture.dy > 120 || (gesture.dy > 24 && speed > 0.5)) dismiss();
    else settle(gesture.panel);
  }

  return (
    <dialog
      ref={el}
      className="sheet"
      aria-label={title}
      onCancel={(event) => {
        // File pickers bubble their own cancel event.
        if (event.target !== event.currentTarget) return;
        event.preventDefault();
        dismiss();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) dismiss();
      }}
    >
      <header
        className="relative shrink-0 touch-none select-none px-5 pb-3 pt-6 sm:px-6"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        <span className="absolute left-1/2 top-2 h-[5px] w-9 -translate-x-1/2 rounded-full bg-foreground/20 sm:hidden" />
        <div className="flex items-center justify-between gap-4">
          {/* First focus target, so phones don't open the keyboard. */}
          <h2 tabIndex={-1} data-autofocus className="outline-none text-[22px] font-bold leading-tight tracking-tight">
            {title}
          </h2>
          <button
            type="button"
            onClick={dismiss}
            aria-label="Close"
            className="press flex size-11 shrink-0 items-center justify-center rounded-full bg-foreground/[0.07] text-muted"
          >
            <Icon name="close" className="size-[18px]" strokeWidth={2.6} />
          </button>
        </div>
      </header>
      <div className="sheet-body px-5 pb-[calc(24px+env(safe-area-inset-bottom))] pt-1 sm:px-6">
        {children}
      </div>
    </dialog>
  );
}

/** iOS-style alert for a destructive choice. Mount it to open. */
export function ConfirmAlert({
  title,
  children,
  confirmLabel,
  cancelLabel = "Cancel",
  busy = false,
  onConfirm,
  onClose,
}: {
  title: string;
  children: ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  busy?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const { el, close } = useDialog(onClose);
  return (
    <dialog
      ref={el}
      className="alert"
      role="alertdialog"
      aria-label={title}
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) close();
      }}
    >
      <div className="p-5 text-center">
        <h2 className="mt-1 text-[19px] font-bold tracking-tight">{title}</h2>
        <p className="mt-2 text-[15px] leading-relaxed text-muted">{children}</p>
        <div className="mt-5 grid gap-2.5">
          <button type="button" onClick={onConfirm} disabled={busy} className="btn btn-danger">
            {confirmLabel}
          </button>
          <button type="button" data-autofocus onClick={close} disabled={busy} className="btn btn-tinted">
            {cancelLabel}
          </button>
        </div>
      </div>
    </dialog>
  );
}
