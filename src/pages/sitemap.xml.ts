import type { APIRoute } from "astro";

const site = import.meta.env.PUBLIC_SITE_URL || "https://ai-cost-calculator-matrix.pages.dev";
const paths = [
  "/",
  "/gpt-cost-calculator/",
  "/claude-cost-calculator/",
  "/ai-api-pricing-comparison/",
  "/openai-gpt5-cost-calculator/",
  "/claude-4-cost-calculator/"
];

export const GET: APIRoute = () => {
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${paths
  .map((path) => {
    const loc = new URL(path, site).toString();
    return `  <url><loc>${loc}</loc><changefreq>daily</changefreq><priority>${path === "/" ? "0.7" : "0.9"}</priority></url>`;
  })
  .join("\n")}
</urlset>`;

  return new Response(body, {
    headers: {
      "Content-Type": "application/xml"
    }
  });
};
