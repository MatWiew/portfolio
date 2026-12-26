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
  async redirects() {
    return [
      {
        source: "/",
        destination: "/pl",
        permanent: false,
      },
      {
        source: "/polityka-prywatnosci",
        destination: "/pl/privacy",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
