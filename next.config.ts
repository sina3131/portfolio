import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The Docker image asks for "standalone": only the few files that the site needs to run.
  output: process.env.BUILD_FOR_DOCKER ? "standalone" : undefined,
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
