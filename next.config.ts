import type { NextConfig } from "next";

const scripts = process.env.NODE_ENV === "development" ? "'self' 'unsafe-inline' 'unsafe-eval'" : "'self' 'unsafe-inline'";

const policy = [
  "default-src 'self'",
  `script-src ${scripts}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self' data:",
  "connect-src 'self' https://raw.githubusercontent.com https://api.github.com",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const shared: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  outputFileTracingRoot: __dirname,
};

const web: NextConfig = {
  ...shared,
  output: "standalone",
  pageExtensions: ["ts", "tsx", "web.tsx"],
  async redirects() {
    return [
      { source: "/:page(nodes|jobs|run|workflows|reset)", destination: "/dashboard/:page", permanent: true },
    ];
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "Content-Security-Policy", value: policy },
          { key: "Strict-Transport-Security", value: "max-age=31536000" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "no-referrer" },
        ],
      },
    ];
  },
};

const desktop: NextConfig = {
  ...shared,
  output: "export",
  pageExtensions: ["tsx", "desktop.tsx"],
  env: { NEXT_PUBLIC_DESKTOP: "1" },
};

export default process.env.SYNAPSE_DESKTOP ? desktop : web;
