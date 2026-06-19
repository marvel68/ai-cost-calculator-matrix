import { defineConfig } from "astro/config";

import cloudflare from "@astrojs/cloudflare";

export default defineConfig({
  site: process.env.PUBLIC_SITE_URL || "https://ai-cost-calculator-matrix.pages.dev",
  output: "static",
  adapter: cloudflare()
});