import { NextResponse } from "next/server";
import { z } from "zod";
import { authenticateApiKey } from "@/lib/security/api-key-auth";
import { verifyBacklink } from "@/lib/seo/backlink-verifier";

const verifySchema = z.object({
  sourceUrl: z.string().url(),
  targetUrl: z.string().url(),
  expectedAnchorText: z.string().optional(),
});

export async function POST(request: Request) {
  const auth = await authenticateApiKey(request);
  if (!auth.ok) {
    return NextResponse.json(
      { error: auth.error },
      { status: auth.status ?? 401 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = verifySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid payload" },
      { status: 400 }
    );
  }

  const result = await verifyBacklink(parsed.data);
  return NextResponse.json({ data: result });
}
