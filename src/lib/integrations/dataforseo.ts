export function isDataForSeoConfigured(): boolean {
  return Boolean(
    process.env.SEO_DATA_PROVIDER === "dataforseo" &&
      process.env.DATAFORSEO_LOGIN &&
      process.env.DATAFORSEO_PASSWORD
  );
}

function getAuthHeader(): string {
  const login = process.env.DATAFORSEO_LOGIN ?? "";
  const password = process.env.DATAFORSEO_PASSWORD ?? "";
  return `Basic ${Buffer.from(`${login}:${password}`).toString("base64")}`;
}

export interface SerpIndexEvidence {
  observed: boolean;
  matchedUrl: string | null;
  matchedTitle: string | null;
  checkedAt: string;
  note: string;
}

/**
 * Queries DataForSEO Google Organic Live SERP for `site:<url>` to gather
 * permitted search visibility evidence for third-party or owned URLs.
 */
export async function checkGoogleSerpIndex(
  targetUrl: string
): Promise<SerpIndexEvidence> {
  if (!isDataForSeoConfigured()) {
    throw new Error(
      "DataForSEO is not configured. Set SEO_DATA_PROVIDER=dataforseo, DATAFORSEO_LOGIN, and DATAFORSEO_PASSWORD."
    );
  }

  const cleanTarget = targetUrl.replace(/^https?:\/\//i, "").replace(/\/$/, "");
  const keyword = `site:${cleanTarget}`;

  const res = await fetch(
    "https://api.dataforseo.com/v3/serp/google/organic/live/advanced",
    {
      method: "POST",
      headers: {
        Authorization: getAuthHeader(),
        "Content-Type": "application/json",
      },
      body: JSON.stringify([
        {
          keyword,
          location_code: 2840,
          language_code: "en",
          depth: 10,
        },
      ]),
    }
  );

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`DataForSEO SERP error (${res.status}): ${errText}`);
  }

  const json = await res.json();
  const task = json?.tasks?.[0];
  if (task?.status_code && task.status_code !== 20000) {
    throw new Error(
      `DataForSEO API (${task.status_code}): ${task.status_message ?? "Request failed"}`
    );
  }

  const items = (task?.result?.[0]?.items ?? []) as Array<{
    type?: string;
    url?: string;
    title?: string;
  }>;

  const organicMatch = items.find((item) => {
    if (item.type !== "organic" || !item.url) return false;
    const itemClean = item.url.replace(/^https?:\/\//i, "").replace(/\/$/, "");
    return itemClean.toLowerCase() === cleanTarget.toLowerCase();
  });

  const now = new Date().toISOString();

  if (organicMatch?.url) {
    return {
      observed: true,
      matchedUrl: organicMatch.url,
      matchedTitle: organicMatch.title ?? null,
      checkedAt: now,
      note: "Exact URL observed in Google organic search results via DataForSEO.",
    };
  }

  return {
    observed: false,
    matchedUrl: null,
    matchedTitle: null,
    checkedAt: now,
    note: "No exact match observed in SERP check; status remains inconclusive until confirmed.",
  };
}

export interface CompetitorSummary {
  target: string;
  backlinks: number | null;
  referringDomains: number | null;
  rank: number | null;
  brokenBacklinks: number | null;
}

export async function fetchCompetitorSummary(
  domain: string
): Promise<CompetitorSummary> {
  if (!isDataForSeoConfigured()) {
    throw new Error("DataForSEO is not configured.");
  }

  const res = await fetch(
    "https://api.dataforseo.com/v3/backlinks/summary/live",
    {
      method: "POST",
      headers: {
        Authorization: getAuthHeader(),
        "Content-Type": "application/json",
      },
      body: JSON.stringify([{ target: domain, include_subdomains: true }]),
    }
  );

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`DataForSEO Backlinks error (${res.status}): ${errText}`);
  }

  const json = await res.json();
  const task = json?.tasks?.[0];
  if (task?.status_code && task.status_code !== 20000) {
    throw new Error(
      `DataForSEO API (${task.status_code}): ${task.status_message ?? "Request failed"}`
    );
  }

  const r = task?.result?.[0] ?? {};
  return {
    target: domain,
    backlinks: typeof r.backlinks === "number" ? r.backlinks : null,
    referringDomains:
      typeof r.referring_domains === "number" ? r.referring_domains : null,
    rank: typeof r.rank === "number" ? r.rank : null,
    brokenBacklinks:
      typeof r.broken_backlinks === "number" ? r.broken_backlinks : null,
  };
}
