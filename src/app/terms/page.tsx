import Link from "next/link";
import { BrandLogo } from "@/components/ui/brand-logo";

export default function TermsOfServicePage() {
  return (
    <div className="min-h-screen bg-background px-4 py-12 text-foreground">
      <div className="mx-auto max-w-3xl space-y-6 rounded-xl border border-border bg-card p-6 sm:p-10">
        <div className="flex items-center justify-between border-b border-divider pb-4">
          <BrandLogo showSubtext />
          <Link
            href="/login"
            className="text-[13px] font-medium text-primary hover:underline"
          >
            Back to App
          </Link>
        </div>

        <h1 className="text-[26px] font-semibold tracking-tight">
          Terms of Service
        </h1>
        <p className="text-[13px] text-muted-foreground">
          Effective Date: January 1, 2027 • ApexRank AI by Apex Codester
        </p>

        <div className="space-y-4 text-[14px] leading-relaxed text-secondary-foreground">
          <p>
            By accessing ApexRank AI, you agree to use the platform solely for
            authorized SEO analysis, backlink verification, and publishing to
            properties you own or are permitted to manage.
          </p>
          <p>
            ApexRank AI provides technical indexability checks, Search Console
            inspections, and IndexNow notifications, and does not guarantee
            search engine inclusion or rankings.
          </p>
          <p>
            Support inquiries:{" "}
            <a
              href="mailto:saimsultan100@gmail.com"
              className="text-primary hover:underline"
            >
              saimsultan100@gmail.com
            </a>
            .
          </p>
        </div>
      </div>
    </div>
  );
}
