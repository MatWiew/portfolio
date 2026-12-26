import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async redirects() {
    return [
      {
        source: "/",
        destination: "/pl",
        permanent: true,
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
