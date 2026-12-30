import { SITE_CONTACT } from "@/lib/site";
import SectionHeading from "./SectionHeading";
import StoreMap from "./StoreMap";
import { Icon, type IconName } from "./ui/Icon";

const facts: { title: string; text: string; icon: IconName; tone?: string }[] = [
  {
    title: "Selling Since 2024",
    text: "Proudly serving customers with quality steel cabinets since 2024.",
    icon: "calendar",
  },
  {
    title: "Cheapest Seller",
    text: "Quality steel cabinets at the most affordable prices you'll find.",
    icon: "tag",
    tone: "green",
  },
  {
    title: "Based in Dasmariñas, Cavite",
    text: "Located in Dasmariñas, Cavite — serving the whole region.",
    icon: "pin",
    tone: "amber",
  },
  {
    title: "Built to Last",
    text: "Heavy-gauge steel, quality finishes, and durable construction.",
    icon: "shield",
    tone: "sand",
  },
  {
    title: "Variety of Styles",
    text: "Full glass, full metal, sliding glass, shelf-type, and more.",
    icon: "cabinet",
    tone: "violet",
  },
];

export default function About() {
  return (
    <section id="about" className="container-page py-12 sm:py-20">
      <div className="grid gap-8 lg:grid-cols-2 lg:gap-16">
        <div>
          <SectionHeading eyebrow="About Us" title="Who We Are" />
          <div className="reveal mt-4 text-[17px] leading-relaxed text-muted sm:text-lg">
            <p>
              OneByte Steel Cabinets sells premium steel cabinets for homes, offices, schools, and
              businesses. Full glass, full metal, sliding glass, and shelf-type styles — built from
              heavy-gauge steel to last.
            </p>
            <p className="mt-4">
              Since 2024, we have been selling quality cabinets at the lowest prices, with friendly
              service from our base in Dasmariñas, Cavite. Whatever you need, we have it.
            </p>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <a href="#products" className="btn btn-primary">
                Browse Products
              </a>
              <a
                href={SITE_CONTACT.facebookUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-tinted"
              >
                Message Us on Facebook
              </a>
            </div>
          </div>
        </div>

        <ul className="glass rows reveal self-center px-5">
          {facts.map((fact) => (
            <li key={fact.title} className="flex items-center gap-4 py-4">
              <span className="glass-icon" data-tone={fact.tone}>
                <Icon name={fact.icon} />
              </span>
              <div className="min-w-0">
                <h3 className="text-[17px] font-semibold leading-snug">{fact.title}</h3>
                <p className="mt-0.5 text-[15px] leading-snug text-muted">{fact.text}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>

      <div className="glass reveal mt-10 grid gap-3 overflow-hidden lg:mt-14 lg:grid-cols-[1fr_1.25fr]">
        <div className="p-5 pb-3 sm:p-8">
          <h3 className="text-[28px] font-bold tracking-tight">Find Us</h3>
          <p className="mt-2 text-[17px] font-semibold text-navy-light">OneByte</p>
          <p className="mt-1 text-[16px] leading-relaxed text-muted">
            Dasmariñas, Cavite — drop by our store or message us anytime for inquiries and quotes.
          </p>
          <p className="mt-4 rounded-2xl bg-amber-100 px-4 py-3 text-[15px] leading-relaxed text-amber-900">
            Please contact us first before visiting, so we can prepare your order.
          </p>
          <div className="mt-5 flex flex-col gap-3 sm:flex-row">
            <a
              href="https://maps.app.goo.gl/hD3GWLsst9YMPEAh6"
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-primary"
            >
              Open in Google Maps
            </a>
            <a
              href="https://www.google.com/maps/dir/?api=1&destination=14.3389871%2C120.9322848"
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-tinted"
            >
              Get Directions
            </a>
          </div>
        </div>
        <StoreMap />
      </div>
    </section>
  );
}
