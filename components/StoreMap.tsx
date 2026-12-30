"use client";

import { useEffect, useRef, useState } from "react";

const EMBED_URL =
  "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d1931.15!2d120.9322848!3d14.3389871!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x0%3A0x0!2zMTTCsDIwJzIwLjQiTiAxMjDCsDU1JzU2LjIiRQ!5e0!3m2!1sen!2sph!4v1710000000000";

/**
 * Google Maps is heavy, so it loads by itself about a screen before it scrolls
 * into view. (The browser's own lazy loading starts it with the page.)
 */
export default function StoreMap() {
  const ref = useRef<HTMLIFrameElement>(null);
  const [near, setNear] = useState(false);

  useEffect(() => {
    if (!ref.current) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setNear(true);
        observer.disconnect();
      },
      { rootMargin: "1000px 0px" }
    );
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);

  return (
    <iframe
      ref={ref}
      src={near ? EMBED_URL : undefined}
      title="OneByte Steel Cabinets location — Dasmariñas, Cavite"
      className="h-80 w-full border-0 bg-navy/[0.06] lg:h-full lg:min-h-[400px]"
      allowFullScreen
      referrerPolicy="no-referrer-when-downgrade"
    />
  );
}
