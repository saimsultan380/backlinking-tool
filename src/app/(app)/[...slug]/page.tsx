import Link from "next/link";
import { ArrowLeft, Layers } from "lucide-react";

export default async function ModulePlaceholderPage({
  params,
}: {
  params: Promise<{ slug: string[] }>;
}) {
  const { slug } = await params;
  const routeName = slug.join(" / ").replace(/-/g, " ");

  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center rounded-xl border border-border bg-card p-8 text-center">
      <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-background text-primary">
        <Layers className="h-5 w-5" />
      </div>
      <h1 className="mt-4 text-[20px] font-semibold capitalize text-foreground">
        {routeName}
      </h1>
      <p className="mt-1.5 max-w-md text-[13px] text-muted-foreground">
        This module is part of the next development phase in{" "}
        <code className="font-mono">docs/DEVELOPMENT_CHECKLIST.md</code>. Core
        schema tables and navigation routes are ready for implementation.
      </p>
      <Link
        href="/dashboard"
        className="mt-5 inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-4 text-[13px] font-medium text-primary-foreground transition hover:bg-primary-hover"
      >
        <ArrowLeft className="h-4 w-4" />
        Return to Dashboard
      </Link>
    </div>
  );
}
