import * as cheerio from "cheerio";
import { ssrfSafeFetch } from "@/lib/seo/ssrf-safe-fetch";
import { normalizeDomain } from "@/lib/utils";
import type { BacklinkLiveStatus } from "@/types/database";

export interface BacklinkVerificationResult {
  httpStatus: number | null;
  liveStatus: BacklinkLiveStatus;
  foundTargetUrl: string | null;
  foundAnchorText: string | null;
  linkAttribute: "follow_eligible" | "nofollow" | "sponsored" | "ugc" | "other";
  relValues: string[];
  evidenceSnippet: string | null;
  redirectChain: string[];
  errorMessage?: string;
}

export async function verifyBacklink(params: {
  sourceUrl: string;
  targetUrl: string;
  expectedAnchorText?: string | null;
}): Promise<BacklinkVerificationResult> {
  const targetDomain = normalizeDomain(params.targetUrl);

  try {
    const res = await ssrfSafeFetch(params.sourceUrl);

    if (res.status === 404 || res.status === 410) {
      return {
        httpStatus: res.status,
        liveStatus: "page_deleted",
        foundTargetUrl: null,
        foundAnchorText: null,
        linkAttribute: "other",
        relValues: [],
        evidenceSnippet: null,
        redirectChain: res.redirectChain,
      };
    }

    if (res.status === 401 || res.status === 403) {
      return {
        httpStatus: res.status,
        liveStatus: "access_restricted",
        foundTargetUrl: null,
        foundAnchorText: null,
        linkAttribute: "other",
        relValues: [],
        evidenceSnippet: null,
        redirectChain: res.redirectChain,
      };
    }

    if (res.status >= 500 || res.status < 200) {
      return {
        httpStatus: res.status,
        liveStatus: "broken_page",
        foundTargetUrl: null,
        foundAnchorText: null,
        linkAttribute: "other",
        relValues: [],
        evidenceSnippet: null,
        redirectChain: res.redirectChain,
      };
    }

    const $ = cheerio.load(res.body);
    let matchedLink: {
      href: string;
      anchor: string;
      relValues: string[];
      snippet: string;
    } | null = null;

    $("a[href]").each((_, el) => {
      if (matchedLink) return;
      const href = ($(el).attr("href") ?? "").trim();
      if (!href || href.startsWith("#") || href.startsWith("mailto:")) return;

      let resolvedHref = href;
      try {
        resolvedHref = new URL(href, res.finalUrl).toString();
      } catch {
        return;
      }

      if (normalizeDomain(resolvedHref) === targetDomain) {
        const anchor = $(el).text().replace(/\s+/g, " ").trim();
        const relRaw = ($(el).attr("rel") ?? "").toLowerCase();
        const relValues = relRaw
          .split(/\s+/)
          .map((r) => r.trim())
          .filter(Boolean);
        const parentText = $(el).parent().text().replace(/\s+/g, " ").trim();
        const snippet = parentText.slice(0, 240);

        matchedLink = {
          href: resolvedHref,
          anchor: anchor || "(image or empty anchor)",
          relValues,
          snippet,
        };
      }
    });

    if (!matchedLink) {
      return {
        httpStatus: res.status,
        liveStatus: "link_missing",
        foundTargetUrl: null,
        foundAnchorText: null,
        linkAttribute: "other",
        relValues: [],
        evidenceSnippet: null,
        redirectChain: res.redirectChain,
      };
    }

    const found = matchedLink as {
      href: string;
      anchor: string;
      relValues: string[];
      snippet: string;
    };

    let linkAttribute: BacklinkVerificationResult["linkAttribute"] =
      "follow_eligible";
    if (found.relValues.includes("sponsored")) {
      linkAttribute = "sponsored";
    } else if (found.relValues.includes("ugc")) {
      linkAttribute = "ugc";
    } else if (found.relValues.includes("nofollow")) {
      linkAttribute = "nofollow";
    }

    let liveStatus: BacklinkLiveStatus = "verified_live";
    if (
      params.expectedAnchorText &&
      params.expectedAnchorText.trim().toLowerCase() !==
        found.anchor.toLowerCase()
    ) {
      liveStatus = "anchor_changed";
    }

    return {
      httpStatus: res.status,
      liveStatus,
      foundTargetUrl: found.href,
      foundAnchorText: found.anchor,
      linkAttribute,
      relValues: found.relValues,
      evidenceSnippet: found.snippet,
      redirectChain: res.redirectChain,
    };
  } catch (err) {
    return {
      httpStatus: null,
      liveStatus: "temporary_failure",
      foundTargetUrl: null,
      foundAnchorText: null,
      linkAttribute: "other",
      relValues: [],
      evidenceSnippet: null,
      redirectChain: [],
      errorMessage:
        err instanceof Error ? err.message : "Verification request failed",
    };
  }
}
