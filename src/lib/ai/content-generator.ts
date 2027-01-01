export function isAiConfigured(): boolean {
  const provider = process.env.AI_PROVIDER ?? "openrouter";
  if (provider === "openai") return Boolean(process.env.OPENAI_API_KEY);
  return Boolean(process.env.OPENROUTER_API_KEY || process.env.OPENAI_API_KEY);
}

export interface GeneratedContentResult {
  title: string;
  body: string;
  provider: string;
  model: string;
  promptTokens: number;
  completionTokens: number;
}

export async function generateBacklinkContent(params: {
  projectName: string;
  websiteUrl: string;
  industry?: string | null;
  targetUrl: string;
  anchorText: string;
  contentType: string;
  platformName?: string;
  objective?: string;
}): Promise<GeneratedContentResult> {
  const openRouterKey = process.env.OPENROUTER_API_KEY;
  const openAiKey = process.env.OPENAI_API_KEY;
  const useOpenRouter =
    (process.env.AI_PROVIDER ?? "openrouter") === "openrouter" &&
    Boolean(openRouterKey);

  const apiKey = useOpenRouter ? openRouterKey : openAiKey;
  if (!apiKey) {
    throw new Error(
      "AI provider is not configured. Add OPENROUTER_API_KEY or OPENAI_API_KEY in .env.local."
    );
  }

  const endpoint = useOpenRouter
    ? "https://openrouter.ai/api/v1/chat/completions"
    : "https://api.openai.com/v1/chat/completions";
  const model =
    process.env.AI_DEFAULT_MODEL ??
    (useOpenRouter ? "openai/gpt-4o-mini" : "gpt-4o-mini");

  const systemPrompt =
    "You are a senior technical SEO writer. Write original, helpful, accurate content with natural contextual links. Never invent fake testimonials, fake customer counts, or guaranteed ranking claims. Return valid JSON with keys: title, body (Markdown).";

  const userPrompt = [
    `Content Type: ${params.contentType}`,
    `Platform: ${params.platformName ?? "Editorial Blog"}`,
    `Brand/Project: ${params.projectName} (${params.websiteUrl})`,
    params.industry ? `Industry: ${params.industry}` : null,
    `Target URL to reference naturally: ${params.targetUrl}`,
    `Preferred Anchor Text: ${params.anchorText}`,
    params.objective ? `Objective: ${params.objective}` : null,
  ]
    .filter(Boolean)
    .join("\n");

  const res = await fetch(endpoint, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
      response_format: { type: "json_object" },
      temperature: 0.6,
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`AI provider error (${res.status}): ${errText}`);
  }

  const json = await res.json();
  const rawContent = json?.choices?.[0]?.message?.content ?? "{}";
  const parsed = JSON.parse(rawContent) as { title?: string; body?: string };

  return {
    title: parsed.title?.trim() || `${params.projectName} — Resource Guide`,
    body: parsed.body?.trim() || rawContent,
    provider: useOpenRouter ? "openrouter" : "openai",
    model,
    promptTokens: Number(json?.usage?.prompt_tokens ?? 0),
    completionTokens: Number(json?.usage?.completion_tokens ?? 0),
  };
}
