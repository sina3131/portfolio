import type { NextConfig } from "next";

/** Rules for the browser: other sites can't show this one in a frame, and it never asks for the camera or the place. */
const safetyHeaders = [
  {
    key: "Content-Security-Policy",
    value: "frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'",
  },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const nextConfig: NextConfig = {
  // The Docker image asks for "standalone": only the few files that the site needs to run.
  output: process.env.BUILD_FOR_DOCKER ? "standalone" : undefined,
  poweredByHeader: false,
  // The story used to have scenes. Links to them still work.
  redirects: async () => [
    { source: "/scene/:number(\\d)", destination: "/mission/:number", permanent: true },
    { source: "/scene/:number(\\d)/underneath", destination: "/mission/:number/underneath", permanent: true },
  ],
  headers: async () => [
    { source: "/:path*", headers: safetyHeaders },
    // The maps of the planets are big and almost never change, so the browser keeps them for a month.
    { source: "/space/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=2592000, stale-while-revalidate=86400" }] },
  ],
  turbopack: {
    rules: {
      // Turns Tailwind's class names into ordinary CSS.
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
