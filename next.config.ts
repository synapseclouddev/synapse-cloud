import type { NextConfig } from "next";

const scripts = process.env.NODE_ENV === "development" ? "'self' 'unsafe-inline' 'unsafe-eval'" : "'self' 'unsafe-inline'";

const policy = [
  "default-src 'self'",
  `script-src ${scripts}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self' data:",
  "connect-src 'self' https://api.github.com https://*.sentry.io",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const markdownAsked = [{ type: "header" as const, key: "accept", value: ".*text/markdown.*" }];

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
      { source: "/favicon.ico", destination: "/icon.svg", permanent: true },
      { source: "/:page(nodes|jobs|run|workflows|reset)", destination: "/dashboard/:page", permanent: true },
    ];
  },
  async rewrites() {
    return {
      beforeFiles: [
        { source: "/", has: markdownAsked, destination: "/md" },
        { source: "/docs", has: markdownAsked, destination: "/md" },
        { source: "/docs/:slug", has: markdownAsked, destination: "/md/docs/:slug" },
      ],
      afterFiles: [],
      fallback: [],
    };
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
          { key: "Link", value: '</llms.txt>; rel="describedby"; type="text/plain"' },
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
