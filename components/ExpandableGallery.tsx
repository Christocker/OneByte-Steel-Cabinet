"use client";

import { useRef, useState } from "react";
import type { InventoryProduct } from "@/lib/products";
import ProductCard from "./ProductCard";
import { Icon } from "./ui/Icon";

const VISIBLE_COUNT = 3;

export default function ExpandableGallery({ products }: { products: InventoryProduct[] }) {
  const [open, setOpen] = useState(false);
  const gridRef = useRef<HTMLDivElement>(null);
  const hiddenCount = Math.max(0, products.length - VISIBLE_COUNT);
  const visible = open ? products : products.slice(0, VISIBLE_COUNT);

  function toggle() {
    if (open) {
      // Return to the top of the list first, so removing the extra cards
      // doesn't leave the visitor further down the page.
      gridRef.current?.scrollIntoView({ behavior: "instant", block: "start" });
    }
    setOpen(!open);
  }

  return (
    <>
      <div
        id="product-grid"
        ref={gridRef}
        className="mt-10 grid scroll-mt-11 gap-4 sm:gap-5 md:grid-cols-2 lg:grid-cols-3"
      >
        {visible.map((product, i) => (
          <div
            key={product.id}
            // Only the first new cards can be on screen when the list opens.
            className={
              i < VISIBLE_COUNT ? "reveal" : i < VISIBLE_COUNT + 6 ? "later rise" : "later"
            }
            style={
              i < VISIBLE_COUNT ? undefined : { animationDelay: `${(i - VISIBLE_COUNT) * 45}ms` }
            }
          >
            <ProductCard product={product} />
          </div>
        ))}
      </div>

      {hiddenCount > 0 && (
        <div className="mt-8 text-center">
          <button
            type="button"
            onClick={toggle}
            aria-expanded={open}
            aria-controls="product-grid"
            className="btn btn-primary"
          >
            {open ? "Show Less" : `View All Cabinets (${hiddenCount} more)`}
            <Icon
              name="down"
              strokeWidth={2.4}
              className={`size-5 transition-transform duration-[400ms] ease-ios ${open ? "rotate-180" : ""}`}
            />
          </button>
        </div>
      )}
    </>
  );
}
