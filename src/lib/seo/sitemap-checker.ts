import * as cheerio from "cheerio";
import { ssrfSafeFetch } from "@/lib/seo/ssrf-safe-fetch";

export interface SitemapCheckResult {
  sitemapUrl: string;
  httpStatus: number;
  type: "urlset" | "sitemapindex" | "unknown";
  urlCount: number;
  sampleUrls: string[];
  targetUrlFound: boolean | null;
  issues: string[];
}

export async function checkSitemap(params: {
  sitemapUrl: string;
  targetUrl?: string;
}): Promise<SitemapCheckResult> {
  const issues: string[] = [];
  const res = await ssrfSafeFetch(params.sitemapUrl);

  if (res.status !== 200) {
    return {
      sitemapUrl: params.sitemapUrl,
      httpStatus: res.status,
      type: "unknown",
      urlCount: 0,
      sampleUrls: [],
      targetUrlFound: null,
      issues: [`Sitemap returned HTTP ${res.status}`],
    };
  }

  const $ = cheerio.load(res.body, { xmlMode: true });
  const urlLocs = $("urlset > url > loc")
    .map((_, el) => $(el).text().trim())
    .get();
  const childSitemaps = $("sitemapindex > sitemap > loc")
    .map((_, el) => $(el).text().trim())
    .get();

  const isIndex = childSitemaps.length > 0;
  const isUrlSet = urlLocs.length > 0;
  const type = isIndex ? "sitemapindex" : isUrlSet ? "urlset" : "unknown";

  if (type === "unknown") {
    issues.push("No <urlset> or <sitemapindex> entries found in XML.");
  }

  const allEntries = isIndex ? childSitemaps : urlLocs;
  const targetNorm = params.targetUrl?.trim().replace(/\/$/, "");
  const targetUrlFound = targetNorm
    ? allEntries.some((u) => u.replace(/\/$/, "") === targetNorm)
    : null;

  return {
    sitemapUrl: res.finalUrl,
    httpStatus: res.status,
    type,
    urlCount: allEntries.length,
    sampleUrls: allEntries.slice(0, 15),
    targetUrlFound,
    issues,
  };
}
