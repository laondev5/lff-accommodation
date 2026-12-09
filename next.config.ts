import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  // The admin home is /admin. These catch the addresses people guess instead
  // of showing a bare 404.
  async redirects() {
    return [
      { source: "/admin/dashboard", destination: "/admin", permanent: false },
      { source: "/admin/dashboard/:path*", destination: "/admin", permanent: false },
      { source: "/dashboard", destination: "/admin", permanent: false },
    ];
  },
};

export default nextConfig;
