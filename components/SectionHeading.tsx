import type { ReactNode } from "react";

export default function SectionHeading({
  eyebrow,
  title,
  dark = false,
  children,
}: {
  eyebrow: string;
  title: string;
  /** On the dark steel background. */
  dark?: boolean;
  children?: ReactNode;
}) {
  return (
    <div className="reveal max-w-2xl">
      <p className={`text-[15px] font-semibold ${dark ? "text-[#9cc3f5]" : "text-navy-light"}`}>
        {eyebrow}
      </p>
      <h2 className="mt-1 text-[36px] font-bold leading-[1.08] tracking-[-0.03em] sm:text-[52px]">
        {title}
      </h2>
      {children && (
        <div
          className={`mt-3 text-[17px] leading-relaxed text-pretty sm:text-lg ${
            dark ? "text-white/75" : "text-muted"
          }`}
        >
          {children}
        </div>
      )}
    </div>
  );
}
