import Image from "next/image";
import { Icon } from "./ui/Icon";

export default function Hero() {
  return (
    <section
      id="home"
      className="container-page grid items-center gap-10 pb-16 pt-28 sm:pt-36 lg:grid-cols-2 lg:gap-14 lg:pb-24 lg:pt-40"
    >
      <div className="stagger text-center lg:text-left">
        <p className="inline-flex rounded-full bg-navy/[0.09] px-4 py-1.5 text-sm font-semibold text-navy">
          OneByte Steel Cabinets
        </p>
        <h1 className="mt-5 text-[42px] font-bold leading-[1.05] tracking-[-0.035em] sm:text-6xl lg:text-[68px]">
          Premium Steel Cabinets <span className="text-navy-light">Built to Last.</span>
        </h1>
        <p className="mx-auto mt-5 max-w-xl text-lg leading-relaxed text-muted text-pretty lg:mx-0">
          Your trusted dealer for secure, durable, and modern steel cabinets — for homes, offices,
          schools, warehouses, and businesses.
        </p>
        <div className="mx-auto mt-8 grid max-w-[320px] gap-3 sm:flex sm:max-w-none sm:justify-center lg:justify-start">
          <a href="#products" className="btn btn-primary">
            Browse Products
          </a>
          <a href="#contact" className="btn btn-tinted">
            Request Quote
          </a>
        </div>
      </div>

      <div className="settle relative mx-auto w-full max-w-[480px]">
        <div className="glass !rounded-[36px] p-2.5">
          <Image
            src="/images/hero/hero.png"
            alt="OneByte Steel Cabinet"
            width={1254}
            height={1254}
            sizes="(max-width: 520px) 92vw, 460px"
            className="h-auto w-full rounded-[27px]"
            preload
            fetchPriority="high"
          />
        </div>
        <div className="glass absolute -bottom-6 left-5 flex items-center gap-3 !rounded-[20px] !bg-[#fdfcfa] py-2.5 pl-2.5 pr-5">
          <span className="glass-icon">
            <Icon name="shield" />
          </span>
          <div>
            <p className="text-[15px] font-semibold leading-tight">Built to last</p>
            <p className="text-[13px] text-muted">Heavy-gauge steel</p>
          </div>
        </div>
      </div>
    </section>
  );
}
