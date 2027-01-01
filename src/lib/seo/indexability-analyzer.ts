import * as cheerio from "cheerio";
import { ssrfSafeFetch } from "@/lib/seo/ssrf-safe-fetch";

export interface IndexabilityResult {
  httpStatus: number | null;
  robotsTxtAllowed: boolean | null;
  metaRobots: string | null;
  xRobotsTag: string | null;
  canonicalUrl: string | null;
  isIndexable: boolean;
  technicalStatus:
    | "indexable"
    | "noindex_meta"
    | "noindex_header"
    | "robots_blocked"
    | "canonicalized_elsewhere"
    | "non_200"
    | "unreachable";
  issues: string[];
  redirectChain: string[];
}

async function checkRobotsTxtAllowed(targetUrl: string): Promise<boolean | null> {
  try {
    const parsed = new URL(targetUrl);
    const robotsUrl = `${parsed.origin}/robots.txt`;
    const res = await ssrfSafeFetch(robotsUrl);
    if (res.status !== 200) return true; // Missing robots.txt allows crawling

    const lines = res.body.split(/\r?\n/);
    let inWildcardOrGooglebot = false;

    for (const rawLine of lines) {
      const line = rawLine.split("#")[0].trim();
      if (!line) continue;

      const lower = line.toLowerCase();
      if (lower.startsWith("user-agent:")) {
        const agent = lower.slice("user-agent:".length).trim();
        inWildcardOrGooglebot = agent === "*" || agent === "googlebot";
      } else if (inWildcardOrGooglebot && lower.startsWith("disallow:")) {
        const disallowedPath = line.slice("disallow:".length).trim();
        if (disallowedPath === "/") return false;
        if (
          disallowedPath &&
          parsed.pathname.startsWith(disallowedPath)
        ) {
          return false;
        }
      }
    }
    return true;
  } catch {
    return null;
  }
}

export async function analyzeIndexability(
  rawUrl: string
): Promise<IndexabilityResult> {
  const issues: string[] = [];

  try {
    const [pageRes, robotsAllowed] = await Promise.all([
      ssrfSafeFetch(rawUrl),
      checkRobotsTxtAllowed(rawUrl),
    ]);

    if (pageRes.status !== 200) {
      issues.push(`HTTP status ${pageRes.status} (expected 200)`);
      return {
        httpStatus: pageRes.status,
        robotsTxtAllowed: robotsAllowed,
        metaRobots: null,
        xRobotsTag: pageRes.headers["x-robots-tag"] ?? null,
        canonicalUrl: null,
        isIndexable: false,
        technicalStatus: "non_200",
        issues,
        redirectChain: pageRes.redirectChain,
      };
    }

    const xRobotsTag = pageRes.headers["x-robots-tag"] ?? null;
    const $ = cheerio.load(pageRes.body);
    const metaRobots =
      $('meta[name="robots"]').attr("content")?.trim() ??
      $('meta[name="googlebot"]').attr("content")?.trim() ??
      null;
    const canonicalUrl =
      $('link[rel="canonical"]').attr("href")?.trim() ?? null;

    if (robotsAllowed === false) {
      issues.push("Blocked by robots.txt Disallow directive");
    }

    const hasNoindexHeader = Boolean(
      xRobotsTag && xRobotsTag.toLowerCase().includes("noindex")
    );
    if (hasNoindexHeader) {
      issues.push(`X-Robots-Tag header contains noindex (${xRobotsTag})`);
    }

    const hasNoindexMeta = Boolean(
      metaRobots && metaRobots.toLowerCase().includes("noindex")
    );
    if (hasNoindexMeta) {
      issues.push(`Meta robots tag contains noindex (${metaRobots})`);
    }

    let canonicalizedElsewhere = false;
    if (canonicalUrl) {
      try {
        const resolvedCanonical = new URL(
          canonicalUrl,
          pageRes.finalUrl
        ).toString();
        if (
          resolvedCanonical.replace(/\/$/, "") !==
          pageRes.finalUrl.replace(/\/$/, "")
        ) {
          canonicalizedElsewhere = true;
          issues.push(`Canonical points to ${resolvedCanonical}`);
        }
      } catch {
        issues.push(`Invalid canonical URL: ${canonicalUrl}`);
      }
    }

    let technicalStatus: IndexabilityResult["technicalStatus"] = "indexable";
    if (hasNoindexHeader) technicalStatus = "noindex_header";
    else if (hasNoindexMeta) technicalStatus = "noindex_meta";
    else if (robotsAllowed === false) technicalStatus = "robots_blocked";
    else if (canonicalizedElsewhere) technicalStatus = "canonicalized_elsewhere";

    return {
      httpStatus: pageRes.status,
      robotsTxtAllowed: robotsAllowed,
      metaRobots,
      xRobotsTag,
      canonicalUrl,
      isIndexable: technicalStatus === "indexable",
      technicalStatus,
      issues,
      redirectChain: pageRes.redirectChain,
    };
  } catch (err) {
    issues.push(
      err instanceof Error ? err.message : "Failed to fetch URL for audit"
    );
    return {
      httpStatus: null,
      robotsTxtAllowed: null,
      metaRobots: null,
      xRobotsTag: null,
      canonicalUrl: null,
      isIndexable: false,
      technicalStatus: "unreachable",
      issues,
      redirectChain: [],
    };
  }
}
