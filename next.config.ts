import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const isProduction = process.env.NODE_ENV === "production";

const nextConfig: NextConfig = {
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          ...(isProduction ? [
            { key: "Strict-Transport-Security", value: "max-age=2592000" },
            {
              key: "Content-Security-Policy",
              value: [
                "default-src 'self'",
                "base-uri 'self'",
                "object-src 'none'",
                "frame-ancestors 'none'",
                "form-action 'self' https://accounts.google.com",
                "script-src 'self' 'unsafe-inline' https://accounts.google.com https://challenges.cloudflare.com",
                "script-src-attr 'none'",
                "style-src 'self' 'unsafe-inline' https://accounts.google.com https://fonts.googleapis.com",
                "font-src 'self' data: https://fonts.gstatic.com",
                "img-src 'self' data: blob: https:",
                "connect-src 'self' https://accounts.google.com https://challenges.cloudflare.com",
                "frame-src 'self' https://accounts.google.com https://challenges.cloudflare.com",
                "worker-src 'self' blob:",
                "upgrade-insecure-requests",
              ].join("; "),
            },
          ] : []),
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
        ],
      },
      {
        source: "/api/v1/files/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          {
            key: "Content-Security-Policy",
            value: "sandbox; default-src 'none'; img-src 'self'; style-src 'unsafe-inline'",
          },
        ],
      },
    ];
  },
  async rewrites() {
    const backendBase = (
      process.env.BACKEND_API_URL ||
      process.env.NEXT_PUBLIC_API_BASE_URL ||
      "https://elevenacademy.runasp.net"
    ).replace(/\/+$/, "");

    return [
      {
        source: "/api/v1/:path*",
        destination: `${backendBase}/api/v1/:path*`,
      },
    ];
  },
  images: {
    localPatterns: [
      { pathname: "/logos/**" },
      { pathname: "/api/v1/files/**" },
    ],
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
      ...(!isProduction
        ? [
            {
              protocol: "http" as const,
              hostname: "localhost",
              port: "5000",
              pathname: "/api/v1/files/**",
            },
            {
              protocol: "https" as const,
              hostname: "localhost",
              port: "7019",
              pathname: "/api/v1/files/**",
            },
            {
              protocol: "https" as const,
              hostname: "localhost",
              port: "5001",
              pathname: "/api/v1/files/**",
            },
          ]
        : []),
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
