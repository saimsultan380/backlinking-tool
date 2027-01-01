"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { AlertCircle, ArrowRight, Lock, Mail } from "lucide-react";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { BrandLogo } from "@/components/ui/brand-logo";

const loginSchema = z.object({
  email: z.string().email("Enter a valid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);
  const supabaseReady = isSupabaseConfigured();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (values: LoginFormValues) => {
    setServerError(null);
    const supabase = createClient();
    if (!supabase) {
      setServerError(
        "Supabase environment variables are not configured. Use Demo Workspace below for local evaluation."
      );
      return;
    }

    const { error } = await supabase.auth.signInWithPassword({
      email: values.email,
      password: values.password,
    });

    if (error) {
      setServerError(error.message);
      return;
    }

    router.push("/dashboard");
    router.refresh();
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4 py-10">
      <div className="w-full max-w-[420px] rounded-xl border border-border bg-card p-6 shadow-xs sm:p-8">
        <div className="mb-6 flex items-center justify-between">
          <div className="rounded-lg border border-border bg-background px-3 py-2">
            <BrandLogo showSubtext />
          </div>
          <span className="rounded-md border border-border bg-muted px-2 py-1 text-[11px] font-medium text-muted-foreground">
            SaaS Portal
          </span>
        </div>

        <h1 className="text-[22px] font-semibold tracking-tight text-foreground">
          Sign in to your workspace
        </h1>
        <p className="mt-1 text-[13px] text-muted-foreground">
          Manage backlink campaigns, verification, and index monitoring.
        </p>

        {!supabaseReady && (
          <div className="mt-4 flex items-start gap-2.5 rounded-lg border border-amber-200 bg-warning-bg p-3 text-[12px] text-warning">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <div>
              <p className="font-medium">Supabase not configured</p>
              <p className="mt-0.5 opacity-90">
                Add <code className="font-mono">NEXT_PUBLIC_SUPABASE_URL</code> in{" "}
                <code className="font-mono">.env.local</code> for live auth, or open the isolated Demo Workspace.
              </p>
            </div>
          </div>
        )}

        {serverError && (
          <div className="mt-4 flex items-start gap-2 rounded-lg border border-red-200 bg-destructive-bg p-3 text-[12px] text-destructive">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{serverError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="email"
              className="mb-1.5 block text-[13px] font-medium text-foreground"
            >
              Work email
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                id="email"
                type="email"
                placeholder="you@agency.com"
                {...register("email")}
                className="h-10 w-full rounded-lg border border-input bg-card pr-3 pl-9 text-[14px] text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
            </div>
            {errors.email && (
              <p className="mt-1 text-[12px] text-destructive">
                {errors.email.message}
              </p>
            )}
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label
                htmlFor="password"
                className="block text-[13px] font-medium text-foreground"
              >
                Password
              </label>
              <span className="text-[12px] text-muted-foreground">
                Min. 8 characters
              </span>
            </div>
            <div className="relative">
              <Lock className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                id="password"
                type="password"
                placeholder="••••••••"
                {...register("password")}
                className="h-10 w-full rounded-lg border border-input bg-card pr-3 pl-9 text-[14px] text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
            </div>
            {errors.password && (
              <p className="mt-1 text-[12px] text-destructive">
                {errors.password.message}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 text-[14px] font-medium text-primary-foreground transition hover:bg-primary-hover disabled:opacity-60"
          >
            {isSubmitting ? "Signing in..." : "Sign in"}
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        <div className="mt-4 border-t border-divider pt-4">
          <Link
            href="/dashboard"
            className="flex h-9 w-full items-center justify-center rounded-lg border border-border bg-secondary px-3 text-[13px] font-medium text-secondary-foreground transition hover:bg-accent"
          >
            Open Isolated Demo Workspace
          </Link>
        </div>

        <p className="mt-5 text-center text-[13px] text-muted-foreground">
          New to ApexRank AI?{" "}
          <Link
            href="/register"
            className="font-medium text-primary hover:underline"
          >
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
