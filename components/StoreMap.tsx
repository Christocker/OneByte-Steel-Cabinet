"use client";

import { useState } from "react";
import { Icon } from "./ui/Icon";

const EMBED_URL =
  "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d1931.15!2d120.9322848!3d14.3389871!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x0%3A0x0!2zMTTCsDIwJzIwLjQiTiAxMjDCsDU1JzU2LjIiRQ!5e0!3m2!1sen!2sph!4v1710000000000";

/** Google Maps is heavy on phones, so it loads only when asked for. */
export default function StoreMap() {
  const [shown, setShown] = useState(false);

  if (shown) {
    return (
      <iframe
        src={EMBED_URL}
        title="OneByte Steel Cabinets location — Dasmariñas, Cavite"
        className="h-72 w-full rounded-[18px] border-0 bg-navy/[0.06] lg:h-full lg:min-h-80"
        allowFullScreen
        referrerPolicy="no-referrer-when-downgrade"
      />
    );
  }

  return (
    <button
      type="button"
      onClick={() => setShown(true)}
      className="press flex h-72 w-full flex-col items-center justify-center gap-3 rounded-[18px] bg-navy/[0.07] text-[17px] font-semibold lg:h-full lg:min-h-80"
    >
      <span className="glass-icon !size-14">
        <Icon name="pin" />
      </span>
      Show Map
    </button>
  );
}
