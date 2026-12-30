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
      <div className="grid grid-cols-2 gap-2 p-2.5">
        {thumbnails.map((src, idx) => (
          <button
            key={`${src}-${idx}`}
            type="button"
            onClick={() => onThumbnailClick?.(idx)}
            aria-label={`View ${product.name} photo ${idx + 1} of ${product.images.length} in full size`}
            className={`press relative w-full overflow-hidden rounded-2xl bg-navy/[0.06] ${
              single ? "col-span-2 aspect-[3/2]" : "aspect-[3/4]"
            }`}
          >
            <Image
              src={src}
              alt={`${product.name} — photo ${idx + 1}`}
              fill
              sizes={
                single
                  ? "(max-width: 767px) 92vw, (max-width: 1023px) 46vw, 350px"
                  : "(max-width: 767px) 46vw, (max-width: 1023px) 23vw, 175px"
              }
              className={single ? "object-contain" : "object-cover"}
            />
          </button>
        ))}

        {product.images.length === 0 && (
          <div className="col-span-2 flex aspect-[3/2] w-full items-center justify-center rounded-2xl bg-navy/[0.06] text-[15px] font-medium text-muted">
            No image
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col px-4 pb-4 pt-1.5">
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
        <p className="mt-1 text-[26px] font-bold tracking-tight text-navy-light">
          {formatPriceDisplay(product.price)}
        </p>
        <p className="mb-4 mt-1 text-[15px] font-medium">
          {product.dimensions} <span className="text-[13px] text-muted">H × W × L</span>
        </p>

        <div className="mt-auto flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-[13px] font-semibold ${getAvailabilityColor(status)}`}
          >
            <span className={`status-dot ${getAvailabilityDotColor(status)}`} />
            {getAvailabilityLabel(status)}
          </span>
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
