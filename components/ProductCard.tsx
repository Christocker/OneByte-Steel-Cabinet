"use client";

import { useState } from "react";
import type { InventoryProduct } from "@/lib/products";
import CatalogCardShell from "./CatalogCardShell";
import PhotoLightbox from "./PhotoLightbox";

export default function ProductCard({
  product,
  standalone = false,
}: {
  product: InventoryProduct;
  /** Shown on its own page, so it is the page heading and needs no link. */
  standalone?: boolean;
}) {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  return (
    <>
      <CatalogCardShell
        product={product}
        linkToProduct={!standalone}
        heading={standalone ? "h1" : "h3"}
        onThumbnailClick={setOpenIndex}
      />

      <PhotoLightbox
        images={product.images}
        group={product.id}
        openIndex={openIndex}
        onClose={() => setOpenIndex(null)}
        label={`${product.name} photo viewer`}
        altPrefix={product.name}
      />
    </>
  );
}
