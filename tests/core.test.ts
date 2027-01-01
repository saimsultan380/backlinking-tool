import test from "node:test";
import assert from "node:assert/strict";
import { csvSafeCell, normalizeDomain } from "../src/lib/utils.ts";
import { assertSafePublicUrl } from "../src/lib/seo/ssrf-safe-fetch.ts";
import { decryptSecret, encryptSecret } from "../src/lib/security/crypto.ts";
import { scoreOpportunityForProject } from "../src/lib/ai/opportunity-scorer.ts";

test("normalizeDomain strips protocol, www, path, and lowercases", () => {
  assert.equal(
    normalizeDomain("https://www.SkyGlassIPTV-App.com/features?ref=1"),
    "skyglassiptv-app.com"
  );
  assert.equal(normalizeDomain("example.com"), "example.com");
});

test("csvSafeCell neutralizes spreadsheet formula injection", () => {
  assert.equal(csvSafeCell("=CMD('calc')"), `"'=CMD('calc')"`);
  assert.equal(csvSafeCell("+1+2"), `"'+1+2"`);
  assert.equal(csvSafeCell("@SUM(A1)"), `"'@SUM(A1)"`);
  assert.equal(csvSafeCell("normal text"), `"normal text"`);
});

test("assertSafePublicUrl blocks localhost, private IPs, and metadata endpoints", async () => {
  await assert.rejects(
    () => assertSafePublicUrl("http://localhost:3000/admin"),
    /Blocked internal/
  );
  await assert.rejects(
    () => assertSafePublicUrl("http://127.0.0.1/"),
    /Blocked private/
  );
  await assert.rejects(
    () => assertSafePublicUrl("http://169.254.169.254/latest/meta-data/"),
    /Blocked private/
  );
  await assert.rejects(
    () => assertSafePublicUrl("http://10.0.0.5/"),
    /Blocked private/
  );
  await assert.rejects(
    () => assertSafePublicUrl("file:///etc/passwd"),
    /Only http and https/
  );
});

test("encryptSecret and decryptSecret round-trip cleanly", () => {
  const original = "wp-app-password-1234-5678";
  const encrypted = encryptSecret(original);
  assert.notEqual(encrypted, original);
  assert.equal(decryptSecret(encrypted), original);
});

test("scoreOpportunityForProject returns deterministic 0-100 score", () => {
  const result = scoreOpportunityForProject(
    {
      id: "1",
      platformName: "G2",
      platformDomain: "g2.com",
      homepageUrl: "https://www.g2.com/",
      submissionUrl: null,
      categoryId: null,
      categoryName: "Review Platforms",
      categorySlug: "review-platforms",
      country: "Global",
      language: "en",
      domainRating: null,
      domainAuthority: null,
      estimatedTraffic: null,
      metricProvider: null,
      metricCollectedAt: null,
      expectedLinkAttribute: "follow_eligible",
      isFree: true,
      estimatedCost: null,
      difficulty: "easy",
      apiSupported: false,
      registrationRequired: true,
      emailVerificationRequired: true,
      manualApprovalRequired: true,
      availabilityStatus: "active",
      submissionInstructions: null,
      platformRules: null,
      lastValidatedAt: null,
      isFavourite: false,
    },
    {
      id: "p1",
      workspaceId: "w1",
      name: "SkyGlass",
      websiteUrl: "https://skyglassiptv-app.com/",
      normalizedDomain: "skyglassiptv-app.com",
      country: "United Kingdom",
      industry: "Digital streaming",
      gscConnected: false,
    }
  );
  assert.ok(result.score >= 0 && result.score <= 100);
  assert.ok(result.reasons.length > 0);
});
