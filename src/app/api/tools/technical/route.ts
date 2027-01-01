import { NextResponse } from "next/server";
import { z } from "zod";
import * as cheerio from "cheerio";
import { ssrfSafeFetch } from "@/lib/seo/ssrf-safe-fetch";
import { normalizeDomain } from "@/lib/utils";

const toolSchema = z.object({
  tool: z.enum(["http_status", "robots_txt", "meta_tags", "internal_links"]),
  url: z.string().url("Valid http/https URL required"),
});

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = toolSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid URL" },
      { status: 400 }
    );
  }

  const { tool, url } = parsed.data;

  try {
    if (tool === "robots_txt") {
      const origin = new URL(url).origin;
      const res = await ssrfSafeFetch(`${origin}/robots.txt`);
      return NextResponse.json({
        tool,
        result: {
          robotsUrl: `${origin}/robots.txt`,
          httpStatus: res.status,
          content: res.body.slice(0, 15000),
        },
      });
    }

    const res = await ssrfSafeFetch(url);

    if (tool === "http_status") {
      return NextResponse.json({
        tool,
        result: {
          requestedUrl: url,
          finalUrl: res.finalUrl,
          httpStatus: res.status,
          redirectChain: res.redirectChain,
          contentType: res.headers["content-type"] ?? "unknown",
          xRobotsTag: res.headers["x-robots-tag"] ?? null,
        },
      });
    }

    const $ = cheerio.load(res.body);

    if (tool === "meta_tags") {
      return NextResponse.json({
        tool,
        result: {
          finalUrl: res.finalUrl,
          httpStatus: res.status,
          title: $("title").text().trim() || null,
          metaDescription:
            $('meta[name="description"]').attr("content")?.trim() || null,
          metaRobots:
            $('meta[name="robots"]').attr("content")?.trim() || null,
          canonical:
            $('link[rel="canonical"]').attr("href")?.trim() || null,
          h1: $("h1").first().text().replace(/\s+/g, " ").trim() || null,
          ogTitle:
            $('meta[property="og:title"]').attr("content")?.trim() || null,
        },
      });
    }

    // internal_links
    const pageDomain = normalizeDomain(res.finalUrl);
    const internal: Array<{ href: string; anchor: string }> = [];
    const external: Array<{ href: string; anchor: string }> = [];

    $("a[href]").each((_, el) => {
      const href = ($(el).attr("href") ?? "").trim();
      if (!href || href.startsWith("#") || href.startsWith("mailto:")) return;
      try {
        const resolved = new URL(href, res.finalUrl).toString();
        const anchor = $(el).text().replace(/\s+/g, " ").trim() || "(empty)";
        if (normalizeDomain(resolved) === pageDomain) {
          if (internal.length < 50) internal.push({ href: resolved, anchor });
        } else {
          if (external.length < 50) external.push({ href: resolved, anchor });
        }
      } catch {
        // skip invalid href
      }
    });

    return NextResponse.json({
      tool,
      result: {
        finalUrl: res.finalUrl,
        internalCount: internal.length,
        externalCount: external.length,
        internal,
        external,
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Tool execution failed" },
      { status: 400 }
    );
  }
}
