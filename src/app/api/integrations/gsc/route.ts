import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import {
  buildGscOAuthUrl,
  isGscConfigured,
  resolveGoogleRedirectUri,
} from "@/lib/integrations/google-search-console";

export async function GET(request: Request) {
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

  const { searchParams } = new URL(request.url);
  const workspaceId = searchParams.get("workspaceId") ?? "";

  const [{ data: connection }, { data: properties }] = await Promise.all([
    supabase
      .from("search_console_connections")
      .select("id, connected_email, status, updated_at")
      .eq("workspace_id", workspaceId)
      .maybeSingle(),
    supabase
      .from("search_console_properties")
      .select("id, site_url, permission_level")
      .eq("workspace_id", workspaceId),
  ]);

  return NextResponse.json({
    configured: isGscConfigured(),
    connection: connection ?? null,
    properties: properties ?? [],
  });
}

export async function POST(request: Request) {
  if (!isGscConfigured()) {
    return NextResponse.json(
      {
        error:
          "Google Search Console OAuth is not configured. Add GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, and GOOGLE_REDIRECT_URI in .env.local.",
      },
      { status: 503 }
    );
  }

  const body = await request.json().catch(() => null);
  const workspaceId = body?.workspaceId as string | undefined;
  if (!workspaceId) {
    return NextResponse.json({ error: "workspaceId required" }, { status: 400 });
  }

  const redirectUri = resolveGoogleRedirectUri(request);
  const authUrl = buildGscOAuthUrl(workspaceId, redirectUri);
  return NextResponse.json({ authUrl });
}
