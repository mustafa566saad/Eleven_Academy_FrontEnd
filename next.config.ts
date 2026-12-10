import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "http",
        hostname: "elevenacademy.runasp.net",
        pathname: "/api/v1/files/**",
      },
      {
        protocol: "https",
        hostname: "elevenacademy.runasp.net",
        pathname: "/api/v1/files/**",
      },
      {
        protocol: "http",
        hostname: "localhost",
        port: "5000",
        pathname: "/api/v1/files/**",
      },
      {
        protocol: "https",
        hostname: "localhost",
        port: "5001",
        pathname: "/api/v1/files/**",
      },
    ],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default withNextIntl(nextConfig);
