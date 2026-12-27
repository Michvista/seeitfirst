import type { NextConfig } from "next";

// The Pi SDK loads from minepi.com and talks to Pi Browser. Frames are not restricted yet: Pi Browser
// and the sandbox may show the app inside a frame, and we have not confirmed which origins they use.
const csp = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' https://*.minepi.com",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "media-src 'self' blob:",
  "connect-src 'self' https://*.minepi.com",
  "frame-src https://*.minepi.com",
  "form-action 'self'",
  "base-uri 'none'",
  "object-src 'none'",
].join("; ");

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    if (process.env.NODE_ENV !== "production") return [];
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: csp },
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "X-Content-Type-Options", value: "nosniff" },
        ],
      },
    ];
  },
};

export default nextConfig;
