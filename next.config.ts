import type { NextConfig } from "next";

// GitHub Pages serves a static export, usually under /<repo>. The deploy workflow sets
// STATIC_EXPORT and PAGES_BASE_PATH; locally they are unset, so `npm run dev` / `npm start` work at "/".
const staticExport = !!process.env.STATIC_EXPORT;
const basePath = process.env.PAGES_BASE_PATH ?? "";

const nextConfig: NextConfig = {
  ...(staticExport && { output: "export", basePath, trailingSlash: true }),
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
