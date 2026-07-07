import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Service worker + manifest are served from /public. Ensure the SW can be
  // registered from the root scope and is never cached staler than itself.
  async headers() {
    return [
      {
        source: "/sw.js",
        headers: [
          { key: "Cache-Control", value: "public, max-age=0, must-revalidate" },
          { key: "Service-Worker-Allowed", value: "/" },
        ],
      },
    ];
  },
};

export default nextConfig;
