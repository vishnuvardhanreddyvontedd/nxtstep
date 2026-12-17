import fs from "node:fs";
import path from "node:path";
import { loadEnvConfig } from "@next/env";
import type { NextConfig } from "next";

function findMonorepoRoot(): string {
  const candidates = [
    path.resolve(process.cwd(), "../.."),
    path.resolve(process.cwd()),
    typeof __dirname === "string" ? path.resolve(__dirname, "../..") : "",
  ].filter(Boolean);

  for (const dir of candidates) {
    if (fs.existsSync(path.join(dir, ".env")) || fs.existsSync(path.join(dir, "package.json"))) {
      if (fs.existsSync(path.join(dir, ".env"))) {
        return dir;
      }
    }
  }

  return path.resolve(process.cwd(), "../..");
}

const rootDir = findMonorepoRoot();
const isDev = process.env.NODE_ENV !== "production";
const { combinedEnv } = loadEnvConfig(rootDir, isDev, console, true);

const nextConfig: NextConfig = {
  poweredByHeader: false,
  transpilePackages: [
    "@nxtstep/design-tokens",
    "@nxtstep/shared",
    "@nxtstep/validation",
    "@nxtstep/api",
  ],
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-DNS-Prefetch-Control", value: "off" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
  // Forward only NEXT_PUBLIC_* variables so Turbopack proxy and client bundles receive them
  env: {
    NEXT_PUBLIC_SUPABASE_URL:
      combinedEnv.NEXT_PUBLIC_SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
    NEXT_PUBLIC_SUPABASE_ANON_KEY:
      combinedEnv.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "",
    NEXT_PUBLIC_APP_URL:
      combinedEnv.NEXT_PUBLIC_APP_URL ?? process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000",
  },
};

export default nextConfig;
