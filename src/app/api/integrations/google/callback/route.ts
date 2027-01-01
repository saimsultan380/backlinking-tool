import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { encryptSecret } from "@/lib/security/crypto";
import { resolveGoogleRedirectUri } from "@/lib/integrations/google-search-console";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const stateWorkspaceId = url.searchParams.get("state");
  const oauthError = url.searchParams.get("error");

  const proto =
    request.headers.get("x-forwarded-proto") ??
    url.protocol.replace(":", "");
  const host = request.headers.get("x-forwarded-host") ?? url.host;
  const requestOrigin = `${proto}://${host}`;
  const isLocalRequest =
    host.startsWith("localhost") || host.startsWith("127.0.0.1");

  const configuredAppUrl = process.env.NEXT_PUBLIC_APP_URL?.trim();
  const baseAppUrl =
    configuredAppUrl && (isLocalRequest || !configuredAppUrl.includes("localhost"))
      ? configuredAppUrl.replace(/\/$/, "")
      : requestOrigin;

  if (oauthError) {
    return NextResponse.redirect(
      `${baseAppUrl}/settings/integrations?gsc_error=${encodeURIComponent(oauthError)}`
    );
  }

  if (!code || !stateWorkspaceId) {
    return NextResponse.redirect(
      `${baseAppUrl}/settings/integrations?gsc_error=missing_code_or_state`
    );
  }

  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const redirectUri = resolveGoogleRedirectUri(request);

  if (!clientId || !clientSecret) {
    return NextResponse.redirect(
      `${baseAppUrl}/settings/integrations?gsc_error=oauth_not_configured`
    );
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.redirect(
      `${baseAppUrl}/settings/integrations?gsc_error=supabase_not_configured`
    );
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.redirect(`${baseAppUrl}/login`);
  }

  try {
    // 1. Exchange authorization code for tokens
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: "authorization_code",
      }),
    });

    if (!tokenRes.ok) {
      const errText = await tokenRes.text();
      throw new Error(`Token exchange failed: ${errText}`);
    }

    const tokens = (await tokenRes.json()) as {
      access_token?: string;
      refresh_token?: string;
    };

    if (!tokens.access_token) {
      throw new Error("Google OAuth did not return an access_token");
    }

    // 2. Fetch Google user email & Search Console properties
    const [userRes, sitesRes] = await Promise.all([
      fetch("https://www.googleapis.com/oauth2/v2/userinfo", {
        headers: { Authorization: `Bearer ${tokens.access_token}` },
      }),
      fetch("https://www.googleapis.com/webmasters/v3/sites", {
        headers: { Authorization: `Bearer ${tokens.access_token}` },
      }),
    ]);

    const googleUser = userRes.ok
      ? ((await userRes.json()) as { email?: string })
      : {};
    const sitesJson = sitesRes.ok
      ? ((await sitesRes.json()) as {
          siteEntry?: Array<{ siteUrl: string; permissionLevel: string }>;
        })
      : { siteEntry: [] };

    const encryptedRefresh = tokens.refresh_token
      ? encryptSecret(tokens.refresh_token)
      : null;

    const { data: conn, error: connError } = await supabase
      .from("search_console_connections")
      .upsert(
        {
          workspace_id: stateWorkspaceId,
          connected_email: googleUser.email ?? user.email ?? null,
          encrypted_refresh_token: encryptedRefresh,
          status: "connected",
        },
        { onConflict: "workspace_id" }
      )
      .select("id")
      .single();

    if (connError || !conn) {
      throw new Error(connError?.message ?? "Failed to save GSC connection");
    }

    const siteEntries = sitesJson.siteEntry ?? [];
    if (siteEntries.length > 0) {
      await supabase.from("search_console_properties").upsert(
        siteEntries.map((s) => ({
          workspace_id: stateWorkspaceId,
          connection_id: conn.id,
          site_url: s.siteUrl,
          permission_level: s.permissionLevel,
        })),
        { onConflict: "workspace_id,site_url" }
      );
    }

    return NextResponse.redirect(
      `${baseAppUrl}/settings/integrations?gsc=connected`
    );
  } catch (err) {
    const msg =
      err instanceof Error ? err.message : "Google Search Console callback failed";
    return NextResponse.redirect(
      `${baseAppUrl}/settings/integrations?gsc_error=${encodeURIComponent(msg)}`
    );
  }
}
