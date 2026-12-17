import fs from "node:fs";
import path from "node:path";
import { loadEnvConfig } from "@next/env";
import { NxtStepApiError } from "@nxtstep/api";

function ensureServerRootEnvLoaded() {
  if (typeof window !== "undefined") {
    throw new Error("env.server.ts must only be imported on the server.");
  }

  if (process.env.GEMINI_API_KEY || process.env.NODE_ENV === "production") {
    return;
  }

  const rootCandidate = path.resolve(/*turbopackIgnore: true*/ process.cwd(), "../..");
  if (fs.existsSync(/*turbopackIgnore: true*/ path.join(rootCandidate, ".env"))) {
    loadEnvConfig(rootCandidate, true, console, true);
  }
}

export function getGeminiApiKey(): string {
  ensureServerRootEnvLoaded();
  const apiKey = process.env.GEMINI_API_KEY?.trim();

  if (!apiKey) {
    throw new NxtStepApiError(
      "AI_UNAVAILABLE",
      "AI service is not configured. Add GEMINI_API_KEY to your server environment.",
      503,
    );
  }

  return apiKey;
}
