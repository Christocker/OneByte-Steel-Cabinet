import { SITE_CONTACT } from "@/lib/site";
import { ChannelIcon } from "./ContactLinks";
import SectionHeading from "./SectionHeading";
import { Icon } from "./ui/Icon";

const MESSAGE_LINKS = [
  {
    label: "Facebook",
    icon: "Facebook Page",
    href: SITE_CONTACT.facebookUrl,
  },
  {
    label: "WhatsApp",
    icon: "WhatsApp",
    href: "https://api.whatsapp.com/send/?phone=639183811094&text&type=phone_number&app_absent=0",
  },
  { label: "Viber", icon: "Viber", href: SITE_CONTACT.viberUrl },
] as const;

const steps = [
  {
    title: "Message Us",
    text: "Send us a message on Facebook, Viber, WhatsApp, or call us.",
    links: true,
  },
  {
    title: "Pick Your Design",
    text: "Choose from our designs, or ask us to show you the full collection.",
    browse: true,
  },
  { title: "Pay Your Way", payment: true },
  {
    title: "Receive Your Cabinet",
    text: "Get your cabinet — delivered to you or ready for pick up.",
  },
];

function MessageLinks() {
  return (
    <div className="mt-4 grid gap-2 sm:grid-cols-3">
      {MESSAGE_LINKS.map(({ label, icon, href }) => (
        <a
          key={label}
          href={href}
          // Viber opens its app directly, so a new tab would stay blank.
          {...(href.startsWith("https:") ? { target: "_blank", rel: "noopener noreferrer" } : {})}
          className="press flex min-h-[54px] items-center gap-3 rounded-2xl bg-background px-2.5 text-[16px] font-semibold"
        >
          <ChannelIcon label={icon} />
          {label}
          <Icon
            name="right"
            className="ml-auto size-4 shrink-0 text-muted sm:max-lg:hidden"
            strokeWidth={2.4}
          />
        </a>
      ))}
    </div>
  );
}

function PaymentOptions() {
  return (
    <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
      <div className="rounded-2xl bg-emerald-600/10 p-4">
        <p className="text-[16px] font-semibold text-emerald-900">Via Lalamove: pay at pick up</p>
        <p className="mt-1 text-[15px] leading-snug text-muted">
          Lalamove won&apos;t leave until the payment is complete.
        </p>
      </div>
      <div className="rounded-2xl bg-background p-4">
        <p className="text-[16px] font-semibold">We deliver: pay after delivery</p>
        <p className="mt-1 text-[15px] leading-snug text-muted">We deliver first, then you pay.</p>
      </div>
    </div>
  );
}

export default function HowToOrder() {
  return (
    <section id="how-to-order" className="container-page py-12 sm:py-20">
      <SectionHeading eyebrow="How to Order" title="Ordering is Easy">
        <p>Four simple steps, and your cabinet is on its way.</p>
      </SectionHeading>

      <ol className="mt-8 grid gap-3 sm:gap-5 lg:grid-cols-[1.5fr_1fr]">
        {steps.map((step, i) => (
          <li key={step.title} className="glass reveal flex flex-col p-5 sm:p-7">
            <div className="flex items-baseline gap-3">
              <span className="text-[40px] font-bold leading-none tracking-[-0.05em] text-navy-light tabular-nums">
                {i + 1}
              </span>
              <h3 className="text-[22px] font-bold tracking-tight">{step.title}</h3>
            </div>
            {step.payment ? (
              <PaymentOptions />
            ) : (
              <p className="mt-2 text-[16px] leading-relaxed text-muted">{step.text}</p>
            )}
            {step.links && <MessageLinks />}
            {step.browse && (
              <div className="mt-auto pt-4">
                <a href="#products" className="btn btn-tinted w-full">
                  View Cabinets
                  <Icon name="right" className="size-4" strokeWidth={2.4} />
                </a>
              </div>
            )}
          </li>
        ))}
      </ol>

      <div className="mt-6 sm:mt-8">
        <a href="#contact" className="btn btn-primary w-full sm:w-auto">
          Start Your Order
          <Icon name="right" className="size-5" strokeWidth={2.4} />
        </a>
      </div>
    </section>
  );
}
