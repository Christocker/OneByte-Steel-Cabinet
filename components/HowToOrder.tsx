import SectionHeading from "./SectionHeading";
import { Icon } from "./ui/Icon";

const steps = [
  {
    title: "Message Us",
    text: "Send us a message on Facebook, Viber, WhatsApp, or call us.",
  },
  {
    title: "Pick Your Design",
    text: "Choose from our designs, or ask us to show you the full collection.",
  },
  { title: "Pay Your Way", payment: true },
  {
    title: "Receive Your Cabinet",
    text: "Get your cabinet — delivered to you or ready for pick up.",
  },
];

function PaymentOptions() {
  return (
    <div className="mt-3 grid gap-2.5">
      <div className="rounded-2xl bg-emerald-600/10 p-3.5">
        <p className="text-[15px] font-semibold text-emerald-900">Via Lalamove: pay at pick up</p>
        <p className="mt-0.5 text-[15px] leading-snug text-muted">
          Lalamove won&apos;t leave until the payment is complete.
        </p>
      </div>
      <div className="rounded-2xl bg-navy/[0.08] p-3.5">
        <p className="text-[15px] font-semibold">We deliver: pay after delivery</p>
        <p className="mt-0.5 text-[15px] leading-snug text-muted">We deliver first, then you pay.</p>
      </div>
    </div>
  );
}

export default function HowToOrder() {
  return (
    <section id="how-to-order" className="container-page py-14 sm:py-20">
      <SectionHeading eyebrow="How to Order" title="Ordering is Easy">
        <p>Four simple steps, and your cabinet is on its way.</p>
      </SectionHeading>

      <ol className="mt-10 grid gap-3 sm:gap-5 md:grid-cols-2 lg:grid-cols-4">
        {steps.map((step, i) => (
          <li key={step.title} className="glass reveal flex gap-4 p-4 sm:p-5 lg:flex-col">
            <span className="glass-icon text-xl font-bold">
              <span>{i + 1}</span>
            </span>
            <div className="min-w-0 flex-1">
              <h3 className="pt-0.5 text-[19px] font-bold tracking-tight">{step.title}</h3>
              {step.payment ? (
                <PaymentOptions />
              ) : (
                <p className="mt-1 text-[16px] leading-relaxed text-muted">{step.text}</p>
              )}
            </div>
          </li>
        ))}
      </ol>

      <div className="mt-8 text-center">
        <a href="#contact" className="btn btn-primary">
          Start Your Order
          <Icon name="right" className="size-5" strokeWidth={2.4} />
        </a>
      </div>
    </section>
  );
}
