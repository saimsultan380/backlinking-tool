import { assertSafePublicUrl } from "@/lib/seo/ssrf-safe-fetch";

function buildBasicAuth(username: string, appPassword: string): string {
  return `Basic ${Buffer.from(`${username}:${appPassword}`).toString("base64")}`;
}

export async function validateWordPressConnection(params: {
  siteUrl: string;
  username: string;
  appPassword: string;
}): Promise<{ valid: boolean; displayName?: string; error?: string }> {
  try {
    const base = await assertSafePublicUrl(params.siteUrl);
    const endpoint = new URL("/wp-json/wp/v2/users/me", base.origin).toString();
    const res = await fetch(endpoint, {
      headers: {
        Authorization: buildBasicAuth(params.username, params.appPassword),
        Accept: "application/json",
      },
    });
    if (!res.ok) {
      return {
        valid: false,
        error: `WordPress API returned HTTP ${res.status}. Verify REST API & Application Password.`,
      };
    }
    const user = await res.json();
    return { valid: true, displayName: user?.name ?? params.username };
  } catch (err) {
    return {
      valid: false,
      error: err instanceof Error ? err.message : "Connection failed",
    };
  }
}

export async function publishWordPressPost(params: {
  siteUrl: string;
  username: string;
  appPassword: string;
  title: string;
  contentHtml: string;
  status: "draft" | "publish";
}): Promise<{ externalPostId: string; publishedUrl: string }> {
  const base = await assertSafePublicUrl(params.siteUrl);
  const endpoint = new URL("/wp-json/wp/v2/posts", base.origin).toString();

  const res = await fetch(endpoint, {
    method: "POST",
    headers: {
      Authorization: buildBasicAuth(params.username, params.appPassword),
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      title: params.title,
      content: params.contentHtml,
      status: params.status,
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`WordPress publish failed (${res.status}): ${errText}`);
  }

  const json = await res.json();
  return {
    externalPostId: String(json.id),
    publishedUrl: String(json.link),
  };
}
