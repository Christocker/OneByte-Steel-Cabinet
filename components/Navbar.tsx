"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import ContactLinks from "./ContactLinks";
import { Icon, type IconName } from "./ui/Icon";
import { Sheet, type SheetHandle } from "./ui/Dialog";

const LINKS: { label: string; href: string; icon: IconName }[] = [
  { label: "Home", href: "#", icon: "home" },
  { label: "Products", href: "#products", icon: "cabinet" },
  { label: "Order", href: "#how-to-order", icon: "list" },
  { label: "About", href: "#about", icon: "info" },
  { label: "Gallery", href: "#gallery", icon: "photos" },
  { label: "FAQ", href: "#faq", icon: "help" },
  { label: "Contact", href: "#contact", icon: "chat" },
];

// The middle slot of the tab bar is the Message button.
const TABS = ["#", "#products", null, "#gallery", "#faq"].map((href) =>
  href === null ? null : LINKS.find((link) => link.href === href)!
);

/** Follows the section crossing the middle of the screen. */
function useCurrentSection() {
  const [current, setCurrent] = useState("#");
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          setCurrent(entry.target.id === "home" ? "#" : `#${entry.target.id}`);
        }
      },
      { rootMargin: "-45% 0px -54% 0px" }
    );
    for (const link of LINKS) {
      const section = document.getElementById(link.href.slice(1) || "home");
      if (section) observer.observe(section);
    }
    return () => observer.disconnect();
  }, []);
  return current;
}

export default function Navbar() {
  const current = useCurrentSection();
  const [open, setOpen] = useState<"menu" | "contact" | null>(null);
  const sheet = useRef<SheetHandle>(null);
  const tabIndex = TABS.findIndex((tab) => tab?.href === current);
  const navRef = useRef<HTMLElement>(null);
  const markRef = useRef<HTMLSpanElement>(null);

  // Slides the highlight under the current link on desktop.
  useEffect(() => {
    const nav = navRef.current;
    const mark = markRef.current;
    if (!nav || !mark) return;
    const place = () => {
      const link = nav.querySelector<HTMLElement>("[aria-current]");
      if (!link) return;
      mark.style.width = `${link.offsetWidth}px`;
      mark.style.transform = `translateX(${link.offsetLeft}px)`;
      mark.style.opacity = "1";
    };
    place();
    // Runs again when the web font or the window changes the link widths.
    const observer = new ResizeObserver(place);
    observer.observe(nav);
    return () => observer.disconnect();
  }, [current]);

  return (
    <>
      <header className="pointer-events-none fixed inset-x-0 top-0 z-40 px-3 pt-[max(10px,env(safe-area-inset-top))]">
        <div className="chrome pointer-events-auto mx-auto flex h-[60px] max-w-[1120px] items-center justify-between gap-3 rounded-full pl-3 pr-2">
          <a href="#" className="press flex min-w-0 items-center gap-2.5">
            <Image
              src="/images/logo/onebyte-logo.jpg"
              alt="OneByte Steel Cabinets logo"
              width={40}
              height={40}
              className="size-10 shrink-0 rounded-full"
            />
            <span className="truncate text-[17px] font-bold tracking-tight">
              OneByte <span className="text-navy-light">Steel</span> Cabinets
            </span>
          </a>

          <nav
            ref={navRef}
            className="relative hidden items-center lg:flex"
            aria-label="Main navigation"
          >
            <span
              ref={markRef}
              aria-hidden="true"
              className="absolute inset-y-0 left-0 rounded-full bg-navy/10 opacity-0 transition-[transform,width,opacity] duration-[450ms] ease-ios"
            />
            {LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                aria-current={current === link.href ? "true" : undefined}
                className="press relative rounded-full px-3.5 py-2.5 text-[15px] font-medium text-muted hover:text-foreground aria-[current]:text-navy"
              >
                {link.label}
              </a>
            ))}
            <Link href="/admin" prefetch={false} className="btn btn-sm btn-tinted ml-2">
              Admin
            </Link>
          </nav>

          <button
            type="button"
            onClick={() => setOpen("menu")}
            aria-label="Open menu"
            className="press flex size-11 shrink-0 items-center justify-center rounded-full lg:hidden"
          >
            <Icon name="menu" className="size-6" />
          </button>
        </div>
      </header>

      {/* Phone and tablet: floating glass tab bar */}
      <nav
        aria-label="Quick navigation"
        className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center px-3.5 pb-[max(14px,env(safe-area-inset-bottom))] lg:hidden"
      >
        <div className="chrome pointer-events-auto w-full max-w-[440px] rounded-full p-1.5">
          <div className="relative grid grid-cols-5">
            <span
              aria-hidden="true"
              className="absolute inset-y-0 left-0 w-1/5 rounded-full bg-navy/10 transition-[transform,opacity] duration-[450ms] ease-ios"
              style={{
                transform: `translateX(${Math.max(0, tabIndex) * 100}%)`,
                opacity: tabIndex < 0 ? 0 : 1,
              }}
            />
            {TABS.map((tab) =>
              tab ? (
                <a
                  key={tab.href}
                  href={tab.href}
                  aria-current={current === tab.href ? "true" : undefined}
                  className="press relative flex h-[54px] min-w-0 flex-col items-center justify-center gap-0.5 text-muted aria-[current]:text-navy"
                >
                  <Icon name={tab.icon} className="size-6" />
                  <span className="text-[11px] font-semibold">{tab.label}</span>
                </a>
              ) : (
                <button
                  key="contact"
                  type="button"
                  onClick={() => setOpen("contact")}
                  aria-label="Message us"
                  className="press flex items-center justify-center"
                >
                  <span className="btn-primary flex size-[50px] items-center justify-center rounded-full">
                    <Icon name="chat" className="size-6" strokeWidth={2.2} />
                  </span>
                </button>
              )
            )}
          </div>
        </div>
      </nav>

      {open === "menu" && (
        <Sheet ref={sheet} title="Menu" onClose={() => setOpen(null)}>
          <nav className="glass rows overflow-hidden" aria-label="Menu">
            {LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => sheet.current?.close()}
                className="press-row flex min-h-[54px] items-center gap-3.5 px-4 text-[17px] font-medium"
              >
                <Icon name={link.icon} className="size-[22px] text-navy-light" />
                {link.label}
                <Icon name="right" className="ml-auto size-4 text-muted" strokeWidth={2.4} />
              </a>
            ))}
          </nav>
          <Link href="/admin" prefetch={false} className="btn btn-tinted mt-4 w-full">
            Admin
          </Link>
        </Sheet>
      )}

      {open === "contact" && (
        <Sheet title="Message Us" onClose={() => setOpen(null)}>
          <ContactLinks />
        </Sheet>
      )}
    </>
  );
}
