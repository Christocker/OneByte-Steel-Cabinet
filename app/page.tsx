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

      <footer id="contact" className="steel rounded-t-[36px] sm:rounded-t-[52px]">
        <div className="container-page pb-[calc(112px+env(safe-area-inset-bottom))] pt-16 sm:pt-24 lg:pb-14">
          <div className="grid gap-8 lg:grid-cols-2 lg:gap-16">
            <SectionHeading eyebrow="Get in Touch" title="Contact Us" dark>
              <p>
                Message us now for inquiries and quotes — we reply as fast as we can. Choose your
                preferred way to reach us.
              </p>
            </SectionHeading>
            <ContactLinks className="reveal text-foreground" />
          </div>

          <div className="mt-14 flex flex-col gap-5 border-t border-white/15 pt-8 sm:flex-row sm:items-center">
            <Image
              src="/images/logo/onebyte-logo.jpg"
              alt="OneByte Steel Cabinets logo"
              width={64}
              height={64}
              className="size-16 shrink-0 rounded-[18px]"
            />
            <div className="text-[15px] leading-relaxed text-white/75">
              <p className="text-[17px] font-bold text-white">OneByte Steel Cabinets</p>
              <p>Selling since 2024 · Dasmariñas, Cavite</p>
              <p className="font-semibold text-white">Store hours: {SITE_CONTACT.hoursSummary}</p>
              <p>{SITE_CONTACT.responseNote}</p>
            </div>
            <Link
              href="/admin"
              prefetch={false}
              className="inline-flex min-h-11 items-center self-start text-[15px] text-white/75 hover:text-white sm:ml-auto sm:self-end sm:px-2"
            >
              Admin
            </Link>
          </div>
        </div>
      </footer>
    </>
  );
}
