import type { APIRoute } from "astro";

const site = import.meta.env.PUBLIC_SITE_URL || "https://ai-cost-calculator-matrix.pages.dev";

export const GET: APIRoute = () =>
  new Response(`User-agent: *\nAllow: /\n\nSitemap: ${new URL("/sitemap.xml", site).toString()}\n`, {
    headers: {
      "Content-Type": "text/plain"
    }
  });
