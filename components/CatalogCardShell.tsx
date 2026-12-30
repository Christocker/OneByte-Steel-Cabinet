import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import type { InventoryProduct } from "@/lib/products";
import { formatPriceDisplay } from "@/lib/format";
import {
  getAvailability,
  getAvailabilityLabel,
  getAvailabilityColor,
  getAvailabilityDotColor,
} from "@/lib/availability";
import { Icon } from "./ui/Icon";

type CatalogCardShellProps = {
  product: InventoryProduct;
  onThumbnailClick?: (index: number) => void;
  showStock?: boolean;
  linkToProduct?: boolean;
  /** The product page uses "h1"; lists of cards use the default "h3". */
  heading?: "h1" | "h3";
  children?: ReactNode;
};

/**
 * Shared visual shell for a cabinet card. Used by the public catalog
 * (`ProductCard`) and by the admin product manager. Pass `children` to render
 * an admin control section directly beneath the card content.
 */
export default function CatalogCardShell({
  product,
  onThumbnailClick,
  showStock = false,
  linkToProduct = false,
  heading: Heading = "h3",
  children,
}: CatalogCardShellProps) {
  const itemNumber = product.displayItemNumber ?? product.itemNumber;
  const status = getAvailability(product.preorder ?? false, product.stock);
  const thumbnails = product.images.slice(0, 2);
  const single = thumbnails.length === 1;

  return (
    <article className="glass flex h-full flex-col overflow-hidden">
      {/* The photos sit side by side like a pair of cabinet doors. */}
      <div className="relative grid grid-cols-2 gap-[2px]">
        {thumbnails.map((src, idx) => (
          <button
            key={`${src}-${idx}`}
            type="button"
            data-photo={`${product.id}:${idx}`}
            onClick={() => onThumbnailClick?.(idx)}
            aria-label={`View ${product.name} photo ${idx + 1} of ${product.images.length} in full size`}
            className={`group relative w-full overflow-hidden bg-navy/[0.07] -outline-offset-4 ${
              single ? "col-span-2 aspect-[3/2]" : "aspect-[3/4]"
            }`}
          >
            <Image
              src={src}
              alt={`${product.name} — photo ${idx + 1}`}
              fill
              sizes={
                single
                  ? "(max-width: 639px) 94vw, (max-width: 1023px) 47vw, 360px"
                  : "(max-width: 639px) 47vw, (max-width: 1023px) 24vw, 180px"
              }
              className={`photo-zoom ${single ? "object-contain" : "object-cover"}`}
            />
          </button>
        ))}

        {product.images.length === 0 && (
          <div className="col-span-2 flex aspect-[3/2] w-full items-center justify-center bg-navy/[0.06] text-[15px] font-medium text-muted">
            No image
          </div>
        )}

        <span
          className={`pointer-events-none absolute left-3 top-3 inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-[13px] font-semibold shadow-[0_2px_8px_rgb(13_32_62/0.18)] ${getAvailabilityColor(status)}`}
        >
          <span className={`status-dot ${getAvailabilityDotColor(status)}`} />
          {getAvailabilityLabel(status)}
        </span>
      </div>

      <div className="flex flex-1 flex-col px-5 pb-5 pt-4">
        <p className="text-[13px] font-semibold text-muted">Item #{itemNumber}</p>
        <Heading className="mt-0.5 text-[19px] font-bold leading-snug tracking-tight">
          {linkToProduct ? (
            <Link
              href={`/products/${product.id}`}
              prefetch={false}
              className="flex items-start justify-between gap-2"
            >
              {product.name}
              <Icon name="right" className="mt-1.5 size-4 shrink-0 text-muted" strokeWidth={2.4} />
            </Link>
          ) : (
            product.name
          )}
        </Heading>
        <p className="mb-3 mt-1 text-[15px] text-muted">
          {product.dimensions} <span className="text-[13px]">H × W × L</span>
        </p>

        <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-2">
          <p className="text-[27px] font-bold leading-none tracking-[-0.03em]">
            {formatPriceDisplay(product.price)}
          </p>
          {showStock && (
            <span className="rounded-full bg-navy/[0.08] px-3 py-1.5 text-[13px] font-semibold">
              Stock: {product.stock}
            </span>
          )}
          {product.assembly_recommended && (
            <span className="rounded-full bg-amber-100 px-3 py-1.5 text-[13px] font-semibold text-amber-800">
              Onsite Assembly Recommended
            </span>
          )}
        </div>
      </div>

      {children && <div className="border-t border-line p-4">{children}</div>}
    </article>
  );
}
