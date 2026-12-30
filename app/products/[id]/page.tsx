import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import ContactLinks, { ChannelIcon } from "@/components/ContactLinks";
import ProductCard from "@/components/ProductCard";
import { Icon } from "@/components/ui/Icon";
import { getInventoryProductById } from "@/lib/inventory";
import { getAvailability, getAvailabilityLabel } from "@/lib/availability";
import { formatPriceDisplay, parseNumericPrice } from "@/lib/format";
import { getSiteUrl, whatsappInquiryUrl } from "@/lib/site";

type RouteParams = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: RouteParams): Promise<Metadata> {
  const { id } = await params;
  // Storage failures must throw (500), never look like a missing product (404),
  // or search engines could drop the listing during an outage.
  const product = await getInventoryProductById(id);
  // Resolve the 404 before the response streams so the status code is a real 404.
  if (!product) notFound();

  const price = formatPriceDisplay(product.price);
  const title = `${product.name} — ${price}`;
  const availability = getAvailabilityLabel(
    getAvailability(product.preorder ?? false, product.stock)
  );
  const description = `${product.name} · ${product.dimensions} · ${availability}. Available at OneByte Steel Cabinets, Dasmariñas, Cavite. Message us for delivery or pick-up.`;

  return {
    title,
    description,
    alternates: { canonical: `/products/${product.id}` },
    openGraph: {
      title,
      description,
      url: `${getSiteUrl()}/products/${product.id}`,
      type: "website",
      ...(product.images[0] ? { images: [{ url: product.images[0] }] } : {}),
    },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function ProductPage({ params }: RouteParams) {
  const { id } = await params;
  const product = await getInventoryProductById(id);
  if (!product) notFound();

  const siteUrl = getSiteUrl();
  const status = getAvailability(product.preorder ?? false, product.stock);
  const numericPrice = parseNumericPrice(product.price);
  const image = product.images[0];

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    ...(image
      ? { image: image.startsWith("/") ? `${siteUrl}${image}` : image }
      : {}),
    ...(numericPrice !== null
      ? {
          offers: {
            "@type": "Offer",
            priceCurrency: "PHP",
            price: numericPrice,
            availability:
              status === "in-stock"
                ? "https://schema.org/InStock"
                : status === "preorder"
                  ? "https://schema.org/PreOrder"
                  : "https://schema.org/OutOfStock",
            url: `${siteUrl}/products/${product.id}`,
          },
        }
      : {}),
  };

  return (
    <main className="container-page max-w-[720px] pb-[max(40px,env(safe-area-inset-bottom))]">
      <div className="sticky top-0 z-30 -mx-1.5 pt-[max(10px,env(safe-area-inset-top))]">
        <Link href="/#products" className="chrome press inline-flex h-12 items-center gap-1 rounded-full pl-3 pr-5 text-[17px] font-semibold text-navy">
          <Icon name="left" className="size-5" strokeWidth={2.4} />
          All Cabinets
        </Link>
      </div>

      <div className="stagger mt-5">
        <ProductCard product={product} standalone />

        <p className="mt-5 px-2 text-[15px] leading-relaxed text-muted">
          Prices and stock may change without prior notice. Message us to confirm
          availability, delivery fee, and pick-up schedule.
        </p>

        <a
          href={whatsappInquiryUrl(product)}
          target="_blank"
          rel="noopener noreferrer"
          className="glass press mt-5 flex min-h-[72px] items-center gap-3.5 px-4"
        >
          <ChannelIcon label="WhatsApp" />
          <span className="min-w-0">
            <span className="block text-[17px] font-semibold">Ask about this cabinet</span>
            <span className="block text-[15px] text-muted">
              Opens WhatsApp with the item already filled in
            </span>
          </span>
          <Icon name="right" className="ml-auto size-4 shrink-0 text-muted" strokeWidth={2.4} />
        </a>

        <section className="mt-8">
          <h2 className="mb-3 px-2 text-[22px] font-bold tracking-tight">Message Us</h2>
          <ContactLinks />
        </section>
      </div>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
    </main>
  );
}
