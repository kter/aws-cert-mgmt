import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  transpilePackages: ["@aws-cert-mgmt/shared"],
  images: { unoptimized: true },
};

export default nextConfig;
