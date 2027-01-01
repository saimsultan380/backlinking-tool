import { NextResponse } from "next/server";
import { z } from "zod";
import * as cheerio from "cheerio";
import { ssrfSafeFetch } from "@/lib/seo/ssrf-safe-fetch";
import { normalizeDomain } from "@/lib/utils";

const auditSchema = z.object({
  url: z.string().url("Valid http/https URL required"),
});

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = auditSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid URL" },
      { status: 400 }
    );
  }

  try {
    const targetUrl = parsed.data.url;
    const origin = new URL(targetUrl).origin;

    const [pageRes, robotsRes] = await Promise.all([
      ssrfSafeFetch(targetUrl),
      ssrfSafeFetch(`${origin}/robots.txt`).catch(() => null),
    ]);

    const $ = cheerio.load(pageRes.body);
    const title = $("title").text().trim();
    const metaDescription =
      $('meta[name="description"]').attr("content")?.trim() ?? "";
    const metaRobots =
      $('meta[name="robots"]').attr("content")?.trim() ?? null;
    const canonical =
      $('link[rel="canonical"]').attr("href")?.trim() ?? null;
    const h1Tags = $("h1")
      .map((_, el) => $(el).text().replace(/\s+/g, " ").trim())
      .get()
      .filter(Boolean);
    const jsonLdCount = $('script[type="application/ld+json"]').length;

    const pageDomain = normalizeDomain(pageRes.finalUrl);
    let internalLinks = 0;
    let externalLinks = 0;
    $("a[href]").each((_, el) => {
      const href = ($(el).attr("href") ?? "").trim();
      if (!href || href.startsWith("#") || href.startsWith("mailto:")) return;
      try {
        const resolved = new URL(href, pageRes.finalUrl).toString();
        if (normalizeDomain(resolved) === pageDomain) internalLinks += 1;
        else externalLinks += 1;
      } catch {
        // ignore invalid href
      }
    });

    const sitemapsFromRobots: string[] = [];
    if (robotsRes && robotsRes.status === 200) {
      for (const line of robotsRes.body.split(/\r?\n/)) {
        const m = line.match(/^sitemap:\s*(.+)$/i);
        if (m?.[1]) sitemapsFromRobots.push(m[1].trim());
      }
    }

    const issues: Array<{ severity: "error" | "warning" | "info"; message: string }> = [];
    const isHttps = pageRes.finalUrl.startsWith("https://");

    if (!isHttps) {
      issues.push({ severity: "error", message: "Site is not served over HTTPS." });
    }
    if (pageRes.status !== 200) {
      issues.push({
        severity: "error",
        message: `Homepage returned HTTP ${pageRes.status} (expected 200).`,
      });
    }
    if (!title) {
      issues.push({ severity: "error", message: "Missing <title> tag." });
    } else if (title.length < 20 || title.length > 65) {
      issues.push({
        severity: "warning",
        message: `Title length is ${title.length} chars (recommended 20–65).`,
      });
    }
    if (!metaDescription) {
      issues.push({
        severity: "warning",
        message: "Missing meta description.",
      });
    }
    if (h1Tags.length === 0) {
      issues.push({ severity: "warning", message: "No H1 heading found." });
    } else if (h1Tags.length > 1) {
      issues.push({
        severity: "info",
        message: `Multiple H1 headings detected (${h1Tags.length}).`,
      });
    }
    if (!canonical) {
      issues.push({
        severity: "warning",
        message: "Missing <link rel=\"canonical\"> tag.",
      });
    }
    if (metaRobots?.toLowerCase().includes("noindex")) {
      issues.push({
        severity: "error",
        message: `Meta robots contains noindex (${metaRobots}).`,
      });
    }
    if (!robotsRes || robotsRes.status !== 200) {
      issues.push({
        severity: "info",
        message: "No robots.txt found at domain root.",
      });
    }

    return NextResponse.json({
      audit: {
        finalUrl: pageRes.finalUrl,
        httpStatus: pageRes.status,
        isHttps,
        title: title || null,
        metaDescription: metaDescription || null,
        metaRobots,
        canonical,
        h1Tags,
        jsonLdCount,
        internalLinks,
        externalLinks,
        robotsTxtFound: Boolean(robotsRes && robotsRes.status === 200),
        sitemaps: sitemapsFromRobots,
        redirectChain: pageRes.redirectChain,
        issues,
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Website audit failed" },
      { status: 400 }
    );
  }
}
