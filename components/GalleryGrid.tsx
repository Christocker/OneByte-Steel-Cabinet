"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import type { GalleryPhoto } from "@/lib/gallery";
import PhotoLightbox from "./PhotoLightbox";
import SectionHeading from "./SectionHeading";

export default function GalleryGrid({ photos }: { photos: GalleryPhoto[] }) {
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const images = useMemo(() => photos.map((photo) => photo.url), [photos]);

  return (
    <section id="gallery" className="container-page py-14 sm:py-20">
      <SectionHeading eyebrow="Gallery" title="In Use">
        <p>Photos of our cabinets at customers&apos; homes and offices.</p>
      </SectionHeading>

      {photos.length === 0 ? (
        <p className="glass mx-auto mt-10 max-w-md px-6 py-10 text-center text-[15px] text-muted">
          No gallery photos yet.
        </p>
      ) : (
        <div className="mt-10 columns-2 gap-2.5 sm:columns-3 sm:gap-4 lg:columns-4">
          {photos.map((photo, i) => (
            <button
              key={photo.id}
              type="button"
              onClick={() => setOpenIndex(i)}
              aria-label={`View photo ${i + 1} of ${photos.length}`}
              className="press mb-2.5 block w-full break-inside-avoid overflow-hidden rounded-[20px] bg-navy/[0.06] sm:mb-4"
            >
              <Image
                src={photo.url}
                alt={`OneByte cabinet at a customer's home — photo ${i + 1}`}
                width={photo.width}
                height={photo.height}
                sizes="(max-width: 639px) 47vw, (max-width: 1023px) 31vw, 270px"
                className="h-auto w-full"
              />
            </button>
          ))}
        </div>
      )}

      <PhotoLightbox
        images={images}
        openIndex={openIndex}
        onClose={() => setOpenIndex(null)}
        altPrefix="OneByte cabinet"
      />
    </section>
  );
}
