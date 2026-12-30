import { Suspense } from "react";
import { DEFAULT_GALLERY, getGallery, type GalleryPhoto } from "@/lib/gallery";
import GalleryGrid from "./GalleryGrid";
import SectionHeading from "./SectionHeading";

async function GalleryPhotos() {
  let photos: GalleryPhoto[];

  try {
    photos = await getGallery();
  } catch (error) {
    // The gallery is non-critical: keep the previous seed visible if the table
    // has not been migrated yet or storage is temporarily unavailable.
    console.error("Gallery could not be loaded; using the fallback gallery.", error);
    photos = DEFAULT_GALLERY.map((photo) => ({ ...photo }));
  }

  return <GalleryGrid photos={photos} />;
}

export default function Gallery() {
  return (
    <section id="gallery" className="container-page py-12 sm:py-20">
      <SectionHeading eyebrow="Gallery" title="In Use">
        <p>Photos of our cabinets at customers&apos; homes and offices.</p>
      </SectionHeading>

      <Suspense fallback={<div className="skeleton mt-8 h-[1765px] lg:h-[1456px] rounded-[26px]" />}>
        <GalleryPhotos />
      </Suspense>
    </section>
  );
}
