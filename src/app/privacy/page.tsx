import Link from "next/link";
import { BrandLogo } from "@/components/ui/brand-logo";

export default function PrivacyPolicyPage() {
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
          Privacy Policy
        </h1>
        <p className="text-[13px] text-muted-foreground">
          Effective Date: January 1, 2027 • ApexRank AI by Apex Codester
        </p>

        <div className="space-y-4 text-[14px] leading-relaxed text-secondary-foreground">
          <p>
            ApexRank AI (&ldquo;we&rdquo;, &ldquo;our&rdquo;, or &ldquo;us&rdquo;) operates the SEO,
            backlink verification, and search indexing platform at{" "}
            <span className="font-mono text-foreground">
              https://backlinking.apexcodester.com
            </span>
            .
          </p>

          <h2 className="text-[16px] font-semibold text-foreground">
            1. Information We Collect
          </h2>
          <p>
            We collect account registration details (name, email address),
            workspace project URLs, and optional third-party integration tokens
            that you explicitly authorize (such as Google Search Console
            read-only OAuth tokens and WordPress REST API credentials).
          </p>

          <h2 className="text-[16px] font-semibold text-foreground">
            2. Google Search Console Data
          </h2>
          <p>
            When you connect Google Search Console, we request read-only access
            (<code className="font-mono">webmasters.readonly</code>) and your
            basic email address to display your verified properties and URL
            Inspection results inside your workspace. OAuth refresh tokens are
            encrypted at rest using AES-256-GCM. We do not sell, share, or use
            your Google Search Console data to train AI models.
          </p>

          <h2 className="text-[16px] font-semibold text-foreground">
            3. Data Isolation & Security
          </h2>
          <p>
            All workspace data is isolated using PostgreSQL Row Level Security.
            You may disconnect integrations or request account deletion at any
            time.
          </p>

          <h2 className="text-[16px] font-semibold text-foreground">
            4. Contact
          </h2>
          <p>
            For privacy questions or data deletion requests, contact{" "}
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
