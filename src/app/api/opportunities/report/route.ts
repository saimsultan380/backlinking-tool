import { NextResponse } from "next/server";
import { z } from "zod";
import { createServerSupabaseClient } from "@/lib/supabase/server";

const reportSchema = z.object({
  workspaceId: z.string().uuid(),
  opportunityId: z.string().uuid(),
  reason: z.string().min(3).max(160),
  details: z.string().max(1000).optional(),
});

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
    return NextResponse.json(
      { error: "Sign in required to report an issue" },
      { status: 401 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = reportSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid report" },
      { status: 400 }
    );
  }

  const { error } = await supabase.from("opportunity_reports").insert({
    workspace_id: parsed.data.workspaceId,
    opportunity_id: parsed.data.opportunityId,
    reported_by: user.id,
    reason: parsed.data.reason.trim(),
    details: parsed.data.details?.trim() || null,
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ submitted: true }, { status: 201 });
}
