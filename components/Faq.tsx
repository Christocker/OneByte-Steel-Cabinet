import { FAQS } from "@/lib/faq";
import SectionHeading from "./SectionHeading";
import { Icon } from "./ui/Icon";

export default function Faq() {
  return (
    <section id="faq" className="container-page py-14 sm:py-20">
      <SectionHeading eyebrow="FAQ" title="Frequently Asked Questions" />

      <div className="glass rows reveal mx-auto mt-8 max-w-3xl overflow-hidden">
        {FAQS.map((faq) => (
          // The shared name keeps one answer open at a time, without JavaScript.
          <details key={faq.question} name="faq" className="accordion">
            <summary className="press-row flex min-h-[60px] items-center justify-between gap-4 px-5 py-3.5 text-[17px] font-semibold">
              {faq.question}
              <Icon name="down" className="size-5 shrink-0 text-muted" strokeWidth={2.2} />
            </summary>
            <p className="px-5 pb-5 text-[16px] leading-relaxed text-muted">{faq.answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
