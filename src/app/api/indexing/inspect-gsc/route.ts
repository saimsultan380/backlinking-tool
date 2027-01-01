import { NextResponse } from "next/server";
import { z } from "zod";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { decryptSecret } from "@/lib/security/crypto";
import { inspectUrlWithGsc } from "@/lib/integrations/google-search-console";

const inspectSchema = z.object({
  workspaceId: z.string().uuid(),
  projectId: z.string().uuid(),
  indexingUrlId: z.string().uuid(),
  url: z.string().url(),
});

async function refreshGoogleAccessToken(refreshToken: string): Promise<string> {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    throw new Error("Google OAuth client credentials are not configured.");
  }

  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      refresh_token: refreshToken,
      grant_type: "refresh_token",
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Failed to refresh Google token: ${errText}`);
  }

  const json = (await res.json()) as { access_token?: string };
  if (!json.access_token) {
    throw new Error("Google token refresh did not return an access_token");
  }
  return json.access_token;
}

function findMatchingGscProperty(
  targetUrl: string,
  properties: Array<{ site_url: string }>
): string | null {
  const parsed = new URL(targetUrl);
  const host = parsed.hostname.replace(/^www\./i, "").toLowerCase();

  for (const prop of properties) {
    if (prop.site_url.startsWith("sc-domain:")) {
      const domain = prop.site_url.slice("sc-domain:".length).toLowerCase();
      if (host === domain || host.endsWith(`.${domain}`)) {
        return prop.site_url;
      }
    } else if (targetUrl.startsWith(prop.site_url)) {
      return prop.site_url;
    }
  }
  return null;
}

export async function POST(request: Request) {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json(
      { error: "Supabase is not configured" },
      { status: 503 }
    );
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = inspectSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid inspection payload" },
      { status: 400 }
    );
  }

  const { workspaceId, projectId, indexingUrlId, url } = parsed.data;

  const [{ data: conn }, { data: props }] = await Promise.all([
    supabase
      .from("search_console_connections")
      .select("encrypted_refresh_token, status")
      .eq("workspace_id", workspaceId)
      .maybeSingle(),
    supabase
      .from("search_console_properties")
      .select("site_url")
      .eq("workspace_id", workspaceId),
  ]);

  if (!conn || conn.status !== "connected" || !conn.encrypted_refresh_token) {
    return NextResponse.json(
      {
        error:
          "Google Search Console is not connected with a refresh token. Reconnect GSC in Settings -> Integrations.",
      },
      { status: 400 }
    );
  }

  const matchingSiteUrl = findMatchingGscProperty(url, props ?? []);
  if (!matchingSiteUrl) {
    return NextResponse.json(
      {
        error:
          "This URL does not belong to any verified Search Console property in your connected Google account.",
      },
      { status: 400 }
    );
  }

  try {
    const refreshToken = decryptSecret(conn.encrypted_refresh_token);
    const accessToken = await refreshGoogleAccessToken(refreshToken);
    const inspection = await inspectUrlWithGsc({
      accessToken,
      siteUrl: matchingSiteUrl,
      inspectionUrl: url,
    });

    const now = new Date().toISOString();
    const googleIndexStatus =
      inspection.verdict === "PASS"
        ? "indexed_confirmed"
        : inspection.verdict === "FAIL" || inspection.verdict === "NEUTRAL"
          ? "not_indexed_confirmed"
          : "awaiting_inspection";

    await supabase.from("index_inspections").insert({
      workspace_id: workspaceId,
      project_id: projectId,
      inspected_url: url,
      verdict: inspection.verdict,
      coverage_state: inspection.coverageState,
      robots_txt_state: inspection.robotsTxtState,
      indexing_state: inspection.indexingState,
      page_fetch_state: inspection.pageFetchState,
      google_canonical: inspection.googleCanonical,
      user_canonical: inspection.userCanonical,
      last_crawl_time: inspection.lastCrawlTime,
      inspected_at: now,
    });

    await supabase
      .from("indexing_urls")
      .update({
        google_index_status: googleIndexStatus,
        evidence_source: "google_url_inspection_api",
        evidence_timestamp: now,
        last_inspection_at: now,
      })
      .eq("id", indexingUrlId)
      .eq("workspace_id", workspaceId);

    return NextResponse.json({
      inspection,
      googleIndexStatus,
      siteUrl: matchingSiteUrl,
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "GSC URL Inspection failed",
      },
      { status: 500 }
    );
  }
}
