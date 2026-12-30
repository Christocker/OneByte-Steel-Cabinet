"use client";

import { useDeferredValue, useMemo, useRef, useState } from "react";
import type { InventoryProduct } from "@/lib/products";
import { getAvailability, type Availability } from "@/lib/availability";
import { filterProducts } from "@/lib/product-filter";
import ProductCard from "./ProductCard";
import { Icon } from "./ui/Icon";

const VISIBLE_COUNT = 6;

type Filter = "all" | Availability;
const FILTERS: { key: Filter; label: string }[] = [
  { key: "all", label: "All" },
  { key: "in-stock", label: "In Stock" },
  { key: "preorder", label: "Pre-Order" },
];

export default function ExpandableGallery({ products }: { products: InventoryProduct[] }) {
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const topRef = useRef<HTMLDivElement>(null);
  // Typing stays instant while the cards catch up.
  const search = useDeferredValue(query);

  const counts = useMemo(() => {
    const result: Record<Filter, number> = {
      all: products.length,
      "in-stock": 0,
      preorder: 0,
      "out-of-stock": 0,
    };
    for (const product of products) {
      result[getAvailability(product.preorder ?? false, product.stock)]++;
    }
    return result;
  }, [products]);
  const filters = FILTERS.filter(({ key }) => key === "all" || counts[key] > 0);

  const matches = useMemo(
    () => filterProducts(products, filter, search),
    [products, filter, search]
  );
  const filtering = filter !== "all" || search.trim() !== "";
  const collapsed = !open && !filtering && matches.length > VISIBLE_COUNT;
  const visible = collapsed ? matches.slice(0, VISIBLE_COUNT) : matches;

  function toggle() {
    if (open) {
      // Return to the top of the list first, so removing the extra cards
      // doesn't leave the visitor further down the page.
      topRef.current?.scrollIntoView({ behavior: "instant", block: "start" });
    }
    setOpen(!open);
  }

  if (products.length === 0) return null;

  return (
    <div ref={topRef} className="mt-8 scroll-mt-11">
      <div className="reveal flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div
          role="group"
          aria-label="Filter cabinets"
          className="grid auto-cols-fr grid-flow-col rounded-full bg-navy/[0.09] p-1 md:min-w-[420px]"
        >
          {filters.map(({ key, label }) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              aria-pressed={filter === key}
              className="press flex min-h-11 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-1.5 text-[15px] font-semibold max-[359px]:gap-1 max-[359px]:text-[13px] text-muted aria-pressed:bg-white aria-pressed:text-foreground aria-pressed:shadow-[0_1px_4px_rgb(13_32_62/0.18)]"
            >
              {label}
              <span className="text-[13px] tabular-nums opacity-70">{counts[key]}</span>
            </button>
          ))}
        </div>
        <label className="relative block md:w-[300px]">
          <span className="sr-only">Search cabinets</span>
          <Icon
            name="search"
            className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-muted"
          />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search cabinets"
            enterKeyHint="search"
            autoComplete="off"
            className="field !min-h-[52px] !rounded-full !pl-11"
          />
        </label>
      </div>

      <p role="status" className={filtering ? "mt-4 px-1 text-[15px] text-muted" : "sr-only"}>
        {filtering && `${matches.length} ${matches.length === 1 ? "cabinet" : "cabinets"} found`}
      </p>

      {matches.length === 0 && (
        <div className="glass mt-4 px-6 py-12 text-center">
          <p className="text-[19px] font-bold">No cabinets match</p>
          <p className="mt-1 text-[16px] text-muted">Try another word, or show every cabinet.</p>
          <button
            type="button"
            onClick={() => {
              setFilter("all");
              setQuery("");
            }}
            className="btn btn-sm btn-tinted mt-5"
          >
            Show All
          </button>
        </div>
      )}

      <div
        id="product-grid"
        // A new key replays the entrance when the filter changes.
        key={filter}
        className="mt-5 grid gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3"
      >
        {visible.map((product, i) => {
          // Cards already on the page reveal on scroll; ones added by a tap rise
          // in, but only those that can be on screen at that moment.
          const first = filter === "all" ? VISIBLE_COUNT : 0;
          const order = i - first;
          return (
            <div
              key={product.id}
              className={order < 0 ? "reveal" : order < 6 ? "later rise" : "later"}
              style={order > 0 && order < 6 ? { animationDelay: `${order * 45}ms` } : undefined}
            >
              <ProductCard product={product} />
            </div>
          );
        })}
      </div>

      {!filtering && products.length > VISIBLE_COUNT && (
        <div className="mt-8 text-center">
          <button
            type="button"
            onClick={toggle}
            aria-expanded={open}
            aria-controls="product-grid"
            className="btn btn-primary max-[359px]:!px-4 max-[359px]:!text-[15px]"
          >
            {open ? "Show Less" : `View All Cabinets (${products.length - VISIBLE_COUNT} more)`}
            <Icon
              name="down"
              strokeWidth={2.4}
              className={`size-5 transition-transform duration-[400ms] ease-ios ${open ? "rotate-180" : ""}`}
            />
          </button>
        </div>
      )}
    </div>
  );
}
