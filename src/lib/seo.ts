export const siteName = "AI Cost Calculator Matrix";

export type SeoConfig = {
  title: string;
  description: string;
  canonicalPath: string;
};

export function canonicalUrl(path: string): string {
  const site = import.meta.env.PUBLIC_SITE_URL || "https://ai-cost-calculator-matrix.pages.dev";
  const normalizedPath = path === "/" || path.endsWith("/") ? path : `${path}/`;
  return new URL(normalizedPath, site).toString();
}
