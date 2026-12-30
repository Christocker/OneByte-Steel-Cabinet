import type { ReactNode } from "react";

export default function SectionHeading({
  eyebrow,
  title,
  children,
}: {
  eyebrow: string;
  title: string;
  children?: ReactNode;
}) {
  return (
    <div className="reveal mx-auto max-w-2xl text-center">
      <p className="text-[15px] font-semibold text-navy-light">{eyebrow}</p>
      <h2 className="mt-1 text-[34px] font-bold leading-tight tracking-[-0.025em] sm:text-5xl">
        {title}
      </h2>
      {children && (
        <div className="mt-3 text-[17px] leading-relaxed text-muted text-pretty">{children}</div>
      )}
    </div>
  );
}
