"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { AlertCircle, ArrowRight, Lock, Mail, User } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { BrandLogo } from "@/components/ui/brand-logo";

const registerSchema = z.object({
  fullName: z.string().min(2, "Enter your full name"),
  email: z.string().email("Enter a valid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

type RegisterFormValues = z.infer<typeof registerSchema>;

export default function RegisterPage() {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
  });

  const onSubmit = async (values: RegisterFormValues) => {
    setServerError(null);
    setSuccessMessage(null);
    const supabase = createClient();

    if (!supabase) {
      setServerError(
        "Supabase environment variables are not configured yet. Configure .env.local to enable live registration."
      );
      return;
    }

    const { error } = await supabase.auth.signUp({
      email: values.email,
      password: values.password,
      options: {
        data: { full_name: values.fullName },
      },
    });

    if (error) {
      setServerError(error.message);
      return;
    }

    setSuccessMessage(
      "Account created. Check your email to verify your address before signing in."
    );
    setTimeout(() => router.push("/login"), 2000);
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4 py-10">
      <div className="w-full max-w-[420px] rounded-xl border border-border bg-card p-6 shadow-xs sm:p-8">
        <div className="mb-6 flex items-center justify-between">
          <div className="rounded-lg border border-border bg-background px-3 py-2">
            <BrandLogo showSubtext />
          </div>
          <span className="rounded-md border border-border bg-muted px-2 py-1 text-[11px] font-medium text-muted-foreground">
            14-Day Trial
          </span>
        </div>

        <h1 className="text-[22px] font-semibold tracking-tight text-foreground">
          Create your ApexRank AI account
        </h1>
        <p className="mt-1 text-[13px] text-muted-foreground">
          Start tracking backlinks, indexability, and search discovery.
        </p>

        {serverError && (
          <div className="mt-4 flex items-start gap-2 rounded-lg border border-red-200 bg-destructive-bg p-3 text-[12px] text-destructive">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{serverError}</span>
          </div>
        )}

        {successMessage && (
          <div className="mt-4 rounded-lg border border-green-200 bg-success-bg p-3 text-[12px] text-success">
            {successMessage}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="fullName"
              className="mb-1.5 block text-[13px] font-medium text-foreground"
            >
              Full name
            </label>
            <div className="relative">
              <User className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                id="fullName"
                type="text"
                placeholder="Saim Ahmed"
                {...register("fullName")}
                className="h-10 w-full rounded-lg border border-input bg-card pr-3 pl-9 text-[14px] text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
            </div>
            {errors.fullName && (
              <p className="mt-1 text-[12px] text-destructive">
                {errors.fullName.message}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="reg-email"
              className="mb-1.5 block text-[13px] font-medium text-foreground"
            >
              Work email
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                id="reg-email"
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
            <label
              htmlFor="reg-password"
              className="mb-1.5 block text-[13px] font-medium text-foreground"
            >
              Password
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                id="reg-password"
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
            {isSubmitting ? "Creating account..." : "Create account"}
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        <p className="mt-5 text-center text-[13px] text-muted-foreground">
          Already have an account?{" "}
          <Link href="/login" className="font-medium text-primary hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
