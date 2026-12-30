import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Lets a test build run beside the live site without replacing it.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  poweredByHeader: false,
  images: {
    // Each upload gets a new URL, so resized photos can be kept for a month.
    minimumCacheTTL: 60 * 60 * 24 * 30,
    remotePatterns: [
      {
        protocol: "https",
        hostname: "*.supabase.co",
        pathname: "/storage/v1/object/**",
      },
    ],
  },
  async headers() {
    return [
      {
        // The site's own photos rarely change; let phones keep them for a day.
        source: "/images/(.*)",
        headers: [
          { key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" },
        ],
      },
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          // Allow the portfolio (and its Vercel previews) to embed this site as a
          // live preview, while keeping clickjacking limited to those ancestors.
          // Add a custom portfolio domain here if it is not on *.vercel.app.
          { key: "Content-Security-Policy", value: "frame-ancestors 'self' https://*.vercel.app" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};

export default nextConfig;
