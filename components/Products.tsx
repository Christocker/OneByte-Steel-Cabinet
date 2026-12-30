import ExpandableGallery from "./ExpandableGallery";
import SectionHeading from "./SectionHeading";
import { getInventory, InventoryConfigurationError } from "@/lib/inventory";
import { CatalogConfigurationError } from "@/lib/catalog";
import { getAvailability } from "@/lib/availability";
import { parseNumericPrice } from "@/lib/format";
import { getSiteUrl } from "@/lib/site";

async function getPublicInventory() {
  try {
    return await getInventory();
  } catch (error) {
    if (
      !(error instanceof InventoryConfigurationError) &&
      !(error instanceof CatalogConfigurationError)
    ) {
      // Supabase reachability/read failures surface to the error boundary.
      throw error;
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

export default async function Products() {
  const inventory = await getPublicInventory();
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
    <section id="products" className="container-page py-14 sm:py-20">
      <SectionHeading eyebrow="Available Now" title="Our Cabinets">
        <p>Every cabinet in our collection — with live stock availability.</p>
        <p className="mt-2 text-[15px] font-semibold">Prices may change without prior notice.</p>
      </SectionHeading>

      <ExpandableGallery products={inventory} />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(itemList).replace(/</g, "\\u003c") }}
      />
    </section>
  );
}
