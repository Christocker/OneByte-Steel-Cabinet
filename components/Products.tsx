import { Suspense } from "react";
import ExpandableGallery from "./ExpandableGallery";
import SectionHeading from "./SectionHeading";
import { getInventory, InventoryConfigurationError } from "@/lib/inventory";
import { CatalogConfigurationError } from "@/lib/catalog";
import { getAvailability } from "@/lib/availability";
import { parseNumericPrice } from "@/lib/format";
import { getSiteUrl } from "@/lib/site";

/** Returns null when the cabinets can't be read right now. */
async function getPublicInventory() {
  try {
    return await getInventory();
  } catch (error) {
    if (
      !(error instanceof InventoryConfigurationError) &&
      !(error instanceof CatalogConfigurationError)
    ) {
      // Say so in this section only, so the contact details stay available.
      console.error("Cabinets could not be loaded.", error);
      return null;
    }

    // Keep the storefront available with an empty state until storage is configured.
    return [];
  }
}

function availabilityUrl(product: { preorder?: boolean; stock: number }): string {
  switch (getAvailability(product.preorder ?? false, product.stock)) {
    case "in-stock":
      return "https://schema.org/InStock";
    case "preorder":
      return "https://schema.org/PreOrder";
    default:
      return "https://schema.org/OutOfStock";
  }
}

async function ProductList() {
  const inventory = await getPublicInventory();
  if (!inventory) {
    return (
      <div role="alert" className="glass mt-8 px-6 py-12 text-center">
        <p className="text-[19px] font-bold">We could not load the cabinets</p>
        <p className="mt-1 text-[16px] text-muted">
          Please refresh the page, or message us and we will help you find the cabinet you need.
        </p>
        <a href="#contact" className="btn btn-sm btn-tinted mt-5">
          Contact Us
        </a>
      </div>
    );
  }
  const siteUrl = getSiteUrl();

  const itemList = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    itemListElement: inventory.map((product, index) => {
      const numericPrice = parseNumericPrice(product.price);
      const image = product.images[0]
        ? product.images[0].startsWith("/")
          ? `${siteUrl}${product.images[0]}`
          : product.images[0]
        : undefined;
      return {
        "@type": "ListItem",
        position: index + 1,
        item: {
          "@type": "Product",
          name: product.name,
          ...(image ? { image } : {}),
          offers: numericPrice !== null
            ? {
                "@type": "Offer",
                priceCurrency: "PHP",
                price: numericPrice,
                availability: availabilityUrl(product),
              }
            : undefined,
        },
      };
    }),
  };

  return (
    <>
      <ExpandableGallery products={inventory} />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(itemList).replace(/</g, "\\u003c") }}
      />
    </>
  );
}

/** Same shape as the real list, so nothing jumps when it arrives. */
function ProductListLoading() {
  return (
    <div className="mt-8" aria-hidden="true">
      <div className="skeleton h-[116px] rounded-[26px] md:h-[52px] md:rounded-full" />
      <div className="mt-5 grid gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="skeleton h-[400px] sm:h-[410px] rounded-[26px]" />
        ))}
      </div>
      <div className="mt-8 h-[52px]" />
    </div>
  );
}

export default function Products() {
  return (
    <section id="products" className="container-page pb-12 pt-16 sm:py-24">
      <SectionHeading eyebrow="Available Now" title="Our Cabinets">
        <p>Every cabinet in our collection — with live stock availability.</p>
        <p className="mt-2 text-[15px] font-semibold">Prices may change without prior notice.</p>
      </SectionHeading>

      <Suspense fallback={<ProductListLoading />}>
        <ProductList />
      </Suspense>
    </section>
  );
}
