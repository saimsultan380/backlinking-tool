import Link from "next/link";
import { HelpCircle, ShieldCheck } from "lucide-react";

export default function SupportPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[24px] font-semibold tracking-tight text-foreground">
          Help & Support
        </h1>
        <p className="mt-0.5 text-[13px] text-muted-foreground">
          Documentation, indexing transparency guide, and Apex Codester support.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="space-y-3 rounded-xl border border-border bg-card p-5">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-primary" />
            <h2 className="text-[15px] font-semibold">
              How Indexing & Verification Work
            </h2>
          </div>
          <ul className="list-disc space-y-2 pl-5 text-[13px] text-secondary-foreground">
            <li>
              <strong>Backlink Verification:</strong> Fetches the live source
              page (SSRF-protected) and parses HTML anchors, rel attributes, and
              status codes.
            </li>
            <li>
              <strong>Indexability Audit:</strong> Checks HTTP 200, robots.txt,
              meta robots, X-Robots-Tag, and canonical URLs.
            </li>
            <li>
              <strong>Google URL Inspection API:</strong> Inspects existing
              index status for your own verified Search Console properties.
            </li>
            <li>
              <strong>IndexNow:</strong> Notifies Bing, Yandex, Seznam, and
              Naver for your verified domain (never counted as Google indexing).
            </li>
          </ul>
        </div>

        <div className="space-y-3 rounded-xl border border-border bg-card p-5">
          <div className="flex items-center gap-2">
            <HelpCircle className="h-4 w-4 text-primary" />
            <h2 className="text-[15px] font-semibold">Contact & Legal</h2>
          </div>
          <p className="text-[13px] text-secondary-foreground">
            Need help with integrations or agency billing? Reach out to{" "}
            <a
              href="mailto:saimsultan100@gmail.com"
              className="text-primary hover:underline"
            >
              saimsultan100@gmail.com
            </a>
            .
          </p>
          <div className="flex gap-4 pt-2 text-[13px]">
            <Link href="/privacy" className="text-primary hover:underline">
              Privacy Policy
            </Link>
            <Link href="/terms" className="text-primary hover:underline">
              Terms of Service
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
