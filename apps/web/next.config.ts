import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@nxtstep/shared", "@nxtstep/validation", "@nxtstep/api"],
};

export default nextConfig;
