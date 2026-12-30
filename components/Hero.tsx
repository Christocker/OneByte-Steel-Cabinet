import Image from "next/image";
import { Icon } from "./ui/Icon";

export default function Hero() {
  return (
    <section id="home" className="steel overflow-hidden rounded-b-[36px] sm:rounded-b-[52px]">
      <div className="container-page grid items-center gap-9 pb-16 pt-[calc(104px+env(safe-area-inset-top))] sm:pb-20 lg:min-h-[min(860px,100svh)] lg:grid-cols-[1.12fr_1fr] lg:gap-14 lg:pb-16 lg:pt-28">
        <div className="stagger">
          <p className="text-[15px] font-semibold text-[#9cc3f5]">OneByte Steel Cabinets</p>
          <h1 className="mt-3 text-[46px] font-bold leading-[1.02] tracking-[-0.04em] sm:text-[68px] lg:text-[80px]">
            Premium Steel Cabinets <span className="text-[#9cc3f5]">Built to Last.</span>
          </h1>
          <p className="mt-5 max-w-[34rem] text-[17px] leading-relaxed text-white/75 text-pretty sm:text-xl">
            Your trusted dealer for secure, durable, and modern steel cabinets — for homes, offices,
            schools, warehouses, and businesses.
          </p>
          <div className="mt-7 flex gap-2.5 sm:gap-3">
            <a href="#products" className="btn btn-light flex-1 whitespace-nowrap !px-2 !text-[16px] sm:flex-none sm:!px-7">
              Browse Products
            </a>
            <a href="#contact" className="btn btn-clear flex-1 whitespace-nowrap !px-2 !text-[16px] sm:flex-none sm:!px-7">
              Request Quote
            </a>
          </div>
        </div>

        <div className="settle relative mx-auto w-full max-w-[520px]">
          <Image
            src="/images/hero/hero.png"
            alt="OneByte Steel Cabinet"
            width={1254}
            height={1254}
            sizes="(max-width: 560px) 92vw, 520px"
            className="h-auto w-full rounded-[28px]"
            preload
            fetchPriority="high"
          />
          <div className="doors" aria-hidden="true">
            <span />
            <span />
          </div>
          <div className="absolute -bottom-6 left-4 flex items-center gap-3 rounded-[20px] bg-white py-2.5 pl-2.5 pr-5 text-foreground shadow-[0_14px_34px_-14px_rgb(0_0_0/0.6)]">
            <span className="glass-icon">
              <Icon name="shield" />
            </span>
            <div>
              <p className="text-[15px] font-semibold leading-tight">Built to last</p>
              <p className="text-[13px] text-muted">Heavy-gauge steel</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
