import Image from "next/image";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import Hero from "@/components/Hero";
import Products from "@/components/Products";
import HowToOrder from "@/components/HowToOrder";
import About from "@/components/About";
import Gallery from "@/components/Gallery";
import Faq from "@/components/Faq";
import ContactLinks from "@/components/ContactLinks";
import SectionHeading from "@/components/SectionHeading";
import StructuredData from "@/components/StructuredData";
import { SITE_CONTACT } from "@/lib/site";

export const dynamic = "force-dynamic";

export default function Home() {
  return (
    <>
      <a
        href="#products"
        className="btn btn-primary sr-only z-50 focus:not-sr-only focus:!fixed focus:left-4 focus:top-4 focus:!px-6 focus:!py-3"
      >
        Skip to products
      </a>
      <StructuredData />
      <Navbar />
      <main>
        <Hero />
        <Products />
        <HowToOrder />
        <About />
        <Gallery />
        <Faq />
      </main>

      <footer
        id="contact"
        className="container-page pb-[calc(110px+env(safe-area-inset-bottom))] pt-14 sm:pt-20 lg:pb-12"
      >
        <SectionHeading eyebrow="Get in Touch" title="Contact Us">
          <p>
            Message us now for inquiries and quotes — we reply as fast as we can. Choose your
            preferred way to reach us.
          </p>
        </SectionHeading>

        <ContactLinks className="mx-auto mt-8 max-w-xl" />

        <div className="mt-12 text-center">
          <Image
            src="/images/logo/onebyte-logo.jpg"
            alt="OneByte Steel Cabinets logo"
            width={64}
            height={64}
            className="mx-auto size-16 rounded-[18px]"
          />
          <p className="mt-3 text-[17px] font-bold">OneByte Steel Cabinets</p>
          <p className="mt-1 text-[15px] text-muted">Selling since 2024 · Dasmariñas, Cavite</p>
          <p className="mt-1 text-[15px] font-semibold">Store hours: {SITE_CONTACT.hoursSummary}</p>
          <p className="mt-1 text-[13px] text-muted">{SITE_CONTACT.responseNote}</p>
          <Link
            href="/admin"
            prefetch={false}
            className="mt-4 inline-flex min-h-11 items-center px-4 text-[13px] text-muted hover:text-navy"
          >
            Admin
          </Link>
        </div>
      </footer>
    </>
  );
}
