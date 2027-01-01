export function isGscConfigured(): boolean {
  return Boolean(
    process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
  );
}

export function resolveGoogleRedirectUri(request: Request): string {
  const url = new URL(request.url);
  const proto =
    request.headers.get("x-forwarded-proto") ??
    url.protocol.replace(":", "");
  const host = request.headers.get("x-forwarded-host") ?? url.host;
  const requestOrigin = `${proto}://${host}`;
  const isLocalRequest =
    host.startsWith("localhost") || host.startsWith("127.0.0.1");

  const configured = process.env.GOOGLE_REDIRECT_URI?.trim();
  if (configured && (isLocalRequest || !configured.includes("localhost"))) {
    return configured;
  }

  return `${requestOrigin}/api/integrations/google/callback`;
}

export function buildGscOAuthUrl(state: string, redirectUri: string): string {
  if (!isGscConfigured()) {
    throw new Error("Google Search Console OAuth credentials are not configured");
  }

  const params = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID!,
    redirect_uri: redirectUri,
    response_type: "code",
    scope:
      "https://www.googleapis.com/auth/webmasters.readonly https://www.googleapis.com/auth/userinfo.email",
    access_type: "offline",
    prompt: "consent",
    state,
  });

  return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
}

export interface GscInspectionSummary {
  verdict: string | null;
  coverageState: string | null;
  robotsTxtState: string | null;
  indexingState: string | null;
  pageFetchState: string | null;
  googleCanonical: string | null;
  userCanonical: string | null;
  lastCrawlTime: string | null;
}

/**
 * Calls Google URL Inspection API strictly for inspecting existing index status
 * of customer-verified properties (never for requesting indexing).
 */
export async function inspectUrlWithGsc(params: {
  accessToken: string;
  siteUrl: string;
  inspectionUrl: string;
}): Promise<GscInspectionSummary> {
  const res = await fetch(
    "https://searchconsole.googleapis.com/v1/urlInspection/index:inspect",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${params.accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        inspectionUrl: params.inspectionUrl,
        siteUrl: params.siteUrl,
      }),
    }
  );

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`GSC URL Inspection failed (${res.status}): ${errText}`);
  }

  const json = await res.json();
  const idx = json?.inspectionResult?.indexStatusResult ?? {};

  return {
    verdict: idx.verdict ?? null,
    coverageState: idx.coverageState ?? null,
    robotsTxtState: idx.robotsTxtState ?? null,
    indexingState: idx.indexingState ?? null,
    pageFetchState: idx.pageFetchState ?? null,
    googleCanonical: idx.googleCanonical ?? null,
    userCanonical: idx.userCanonical ?? null,
    lastCrawlTime: idx.lastCrawlTime ?? null,
  };
}
