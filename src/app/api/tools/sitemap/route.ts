import { NextResponse } from "next/server";
import { z } from "zod";
import { checkSitemap } from "@/lib/seo/sitemap-checker";

const sitemapSchema = z.object({
  sitemapUrl: z.string().url("Valid sitemap XML URL required"),
  targetUrl: z.string().url().optional().or(z.literal("")),
});

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = sitemapSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid sitemap URL" },
      { status: 400 }
    );
  }

  try {
    const result = await checkSitemap({
      sitemapUrl: parsed.data.sitemapUrl,
      targetUrl: parsed.data.targetUrl || undefined,
    });
    return NextResponse.json({ result });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Failed to inspect sitemap",
      },
      { status: 400 }
    );
  }
}
