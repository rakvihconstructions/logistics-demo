import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";

export default function config(phase: string): NextConfig {
  return {
    // `npm run dev` writes to .next-dev and `npm run build` to .next, so running a
    // build while the dev server is open can no longer corrupt the dev server
    // (which showed pages without styles / "Cannot find module" errors).
    distDir: phase === PHASE_DEVELOPMENT_SERVER ? ".next-dev" : ".next",
    images: {
      unoptimized: true,
    },
  };
}
