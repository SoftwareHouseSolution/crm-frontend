import type { NextConfig } from "next";

// The browser only talks to this Next.js origin (P-04). Requests to /api/* are forwarded to
// Django, so the session cookie stays first-party. In production a reverse proxy routes /api
// to Django on the same domain instead, and this rewrite is not used.
const backendOrigin = process.env.BACKEND_ORIGIN ?? "http://localhost:8000";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: `${backendOrigin}/api/:path*`,
      },
    ];
  },
};

export default nextConfig;
