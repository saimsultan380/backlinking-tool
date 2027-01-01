"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { AlertCircle, Plus, X } from "lucide-react";
import type { BacklinkCategory } from "@/types/opportunities";

const schema = z.object({
  platformName: z.string().min(2, "Platform name is required"),
  homepageUrl: z.string().url("Valid URL starting with http/https required"),
  submissionUrl: z.string().url("Valid URL").optional().or(z.literal("")),
  categoryId: z.string().optional(),
  country: z.string().optional(),
  expectedLinkAttribute: z.enum([
    "follow_eligible",
    "nofollow",
    "ugc",
    "sponsored",
    "unknown",
  ]),
  difficulty: z.enum(["easy", "medium", "hard"]),
  isFree: z.boolean(),
  apiSupported: z.boolean(),
  submissionInstructions: z.string().optional(),
});

type FormValues = z.infer<typeof schema>;

interface AddOpportunityModalProps {
  open: boolean;
  categories: BacklinkCategory[];
  onClose: () => void;
  onSuccess: () => void;
}

export function AddOpportunityModal({
  open,
  categories,
  onClose,
  onSuccess,
}: AddOpportunityModalProps) {
  const [error, setError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      expectedLinkAttribute: "nofollow",
      difficulty: "medium",
      isFree: true,
      apiSupported: false,
      country: "Global",
    },
  });

  if (!open) return null;

  const onSubmit = async (values: FormValues) => {
    setError(null);
    const res = await fetch("/api/opportunities", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error ?? "Failed to add opportunity");
      return;
    }
    reset();
    onSuccess();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl border border-border bg-card p-6 shadow-xl">
        <div className="flex items-center justify-between border-b border-divider pb-3">
          <div className="flex items-center gap-2">
            <Plus className="h-4 w-4 text-primary" />
            <h2 className="text-[16px] font-semibold text-foreground">
              Add Backlink Opportunity
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-muted-foreground hover:bg-muted"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {error && (
          <div className="mt-4 flex items-start gap-2 rounded-lg border border-red-200 bg-destructive-bg p-3 text-[12px] text-destructive">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="mt-4 space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[13px] font-medium">
                Platform Name
              </label>
              <input
                type="text"
                placeholder="e.g. Hacker News"
                {...register("platformName")}
                className="h-9 w-full rounded-lg border border-input bg-background px-3 text-[13px] outline-none focus:border-primary"
              />
              {errors.platformName && (
                <p className="mt-1 text-[11px] text-destructive">
                  {errors.platformName.message}
                </p>
              )}
            </div>
            <div>
              <label className="mb-1 block text-[13px] font-medium">
                Category
              </label>
              <select
                {...register("categoryId")}
                className="h-9 w-full rounded-lg border border-input bg-background px-2.5 text-[13px] outline-none focus:border-primary"
              >
                <option value="">Select category...</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-[13px] font-medium">
              Homepage URL
            </label>
            <input
              type="url"
              placeholder="https://news.ycombinator.com/"
              {...register("homepageUrl")}
              className="h-9 w-full rounded-lg border border-input bg-background px-3 text-[13px] outline-none focus:border-primary"
            />
            {errors.homepageUrl && (
              <p className="mt-1 text-[11px] text-destructive">
                {errors.homepageUrl.message}
              </p>
            )}
          </div>

          <div>
            <label className="mb-1 block text-[13px] font-medium">
              Submission URL (Optional)
            </label>
            <input
              type="url"
              placeholder="https://news.ycombinator.com/submit"
              {...register("submissionUrl")}
              className="h-9 w-full rounded-lg border border-input bg-background px-3 text-[13px] outline-none focus:border-primary"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-[13px] font-medium">
                Link Attribute
              </label>
              <select
                {...register("expectedLinkAttribute")}
                className="h-9 w-full rounded-lg border border-input bg-background px-2 text-[13px]"
              >
                <option value="follow_eligible">Follow</option>
                <option value="nofollow">Nofollow</option>
                <option value="ugc">UGC</option>
                <option value="sponsored">Sponsored</option>
                <option value="unknown">Unknown</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[13px] font-medium">
                Difficulty
              </label>
              <select
                {...register("difficulty")}
                className="h-9 w-full rounded-lg border border-input bg-background px-2 text-[13px]"
              >
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[13px] font-medium">
                Country
              </label>
              <input
                type="text"
                {...register("country")}
                className="h-9 w-full rounded-lg border border-input bg-background px-3 text-[13px]"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-5 pt-1 text-[13px]">
            <label className="flex items-center gap-2">
              <input type="checkbox" {...register("isFree")} />
              Free submission
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" {...register("apiSupported")} />
              Official API supported
            </label>
          </div>

          <div>
            <label className="mb-1 block text-[13px] font-medium">
              Submission Instructions (Optional)
            </label>
            <textarea
              rows={2}
              {...register("submissionInstructions")}
              placeholder="Steps to submit or publish..."
              className="w-full rounded-lg border border-input bg-background p-2.5 text-[13px] outline-none focus:border-primary"
            />
          </div>

          <div className="flex justify-end gap-2 border-t border-divider pt-4">
            <button
              type="button"
              onClick={onClose}
              className="h-9 rounded-lg border border-border px-3 text-[13px] font-medium hover:bg-muted"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="h-9 rounded-lg bg-primary px-4 text-[13px] font-medium text-primary-foreground hover:bg-primary-hover disabled:opacity-60"
            >
              {isSubmitting ? "Saving..." : "Save Opportunity"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
