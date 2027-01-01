import { NextResponse } from "next/server";
import { z } from "zod";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import {
  generateBacklinkContent,
  isAiConfigured,
} from "@/lib/ai/content-generator";

const generateSchema = z.object({
  workspaceId: z.string().uuid(),
  projectName: z.string().min(1),
  websiteUrl: z.string().url(),
  industry: z.string().optional().nullable(),
  targetUrl: z.string().url(),
  anchorText: z.string().min(1),
  contentType: z.string().default("article"),
  platformName: z.string().optional(),
  objective: z.string().optional(),
});

export async function POST(request: Request) {
  if (!isAiConfigured()) {
    return NextResponse.json(
      {
        error:
          "AI provider is not configured. Add OPENROUTER_API_KEY or OPENAI_API_KEY in .env.local to generate content.",
      },
      { status: 503 }
    );
  }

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
  const parsed = generateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid AI prompt payload" },
      { status: 400 }
    );
  }

  try {
    const result = await generateBacklinkContent(parsed.data);

    await supabase.from("ai_usage").insert({
      workspace_id: parsed.data.workspaceId,
      provider: result.provider,
      model: result.model,
      prompt_tokens: result.promptTokens,
      completion_tokens: result.completionTokens,
      estimated_cost_usd: 0,
    });

    return NextResponse.json({ generated: result });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Failed to generate content",
      },
      { status: 500 }
    );
  }
}
