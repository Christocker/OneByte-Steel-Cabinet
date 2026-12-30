import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import { getSiteUrl } from "@/lib/site";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  // Apple devices use their own system font and never need this file.
  preload: false,
  // A late font never swaps in and moves the text. Slow first visits keep the
  // size-matched fallback; later visits use the cached file.
  display: "optional",
});

// Runs before first paint: weaker devices and data-saver connections get solid
// bars in place of live blur.
const LITE_CHECK = `try{var n=navigator,c=n.connection;if(n.deviceMemory<=2||n.hardwareConcurrency<=2||(c&&c.saveData))document.documentElement.dataset.lite=""}catch(e){}`;

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  title: {
    default: "Steel Cabinets for Sale in Dasmariñas, Cavite | OneByte",
    template: "%s | OneByte Steel Cabinets",
  },
  description:
    "Steel cabinets in Dasmariñas, Cavite: full glass, half glass, sliding, full metal, wardrobes, and filing cabinets. Message us for prices, delivery, and pick-up.",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: "Steel Cabinets for Sale in Dasmariñas, Cavite | OneByte",
    description:
      "Full glass, half glass, sliding, full metal, wardrobes, and filing cabinets. Message us for prices, delivery, and pick-up.",
    url: getSiteUrl(),
    siteName: "OneByte Steel Cabinets",
    locale: "en_PH",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Steel Cabinets for Sale in Dasmariñas, Cavite | OneByte",
    description:
      "Full glass, half glass, sliding, full metal, wardrobes, and filing cabinets. Message us for prices, delivery, and pick-up.",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#0f2543",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en-PH"
      className={geistSans.variable}
      data-scroll-behavior="smooth"
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: LITE_CHECK }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
