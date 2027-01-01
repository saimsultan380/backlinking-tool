import type { BacklinkOpportunity } from "@/types/opportunities";
import type { ProjectSummary } from "@/types/database";

export interface OpportunityScoreResult {
  score: number;
  reasons: string[];
  breakdown: {
    topicalRelevance: number;
    audienceRelevance: number;
    editorialQuality: number;
    placementQuality: number;
    historicalReliability: number;
    easeOfSubmission: number;
  };
}

/**
 * Transparent 0-100 internal recommendation score (never presented as third-party DR/DA).
 */
export function scoreOpportunityForProject(
  opp: BacklinkOpportunity,
  project: ProjectSummary | null
): OpportunityScoreResult {
  const reasons: string[] = [];

  // 1. Topical relevance (max 30)
  let topicalRelevance = 16;
  const industry = (project?.industry ?? "").toLowerCase();
  const catName = opp.categoryName.toLowerCase();
  if (
    industry &&
    (catName.includes("tech") ||
      catName.includes("saas") ||
      catName.includes("product") ||
      catName.includes("review"))
  ) {
    topicalRelevance = 25;
    reasons.push(`Strong category fit for ${project?.industry}`);
  } else {
    reasons.push(`General relevance via ${opp.categoryName}`);
  }

  // 2. Audience & geo relevance (max 20)
  let audienceRelevance = 12;
  if (
    !opp.country ||
    opp.country.toLowerCase() === "global" ||
    (project?.country &&
      opp.country.toLowerCase() === project.country.toLowerCase())
  ) {
    audienceRelevance = 18;
    reasons.push(`Geographic match (${opp.country ?? "Global"})`);
  }

  // 3. Editorial quality (max 20)
  const editorialQuality = opp.manualApprovalRequired ? 18 : 14;
  if (opp.manualApprovalRequired) {
    reasons.push("Editorial review helps filter low-quality spam");
  }

  // 4. Placement quality (max 15)
  const placementQuality =
    opp.expectedLinkAttribute === "follow_eligible" ? 14 : 10;
  if (opp.expectedLinkAttribute === "follow_eligible") {
    reasons.push("Follow-eligible link placement");
  }

  // 5. Historical reliability (max 10)
  const historicalReliability = opp.availabilityStatus === "active" ? 9 : 4;

  // 6. Ease of submission (max 5)
  const easeOfSubmission =
    opp.difficulty === "easy" ? 5 : opp.difficulty === "medium" ? 3 : 1;

  const score = Math.min(
    100,
    topicalRelevance +
      audienceRelevance +
      editorialQuality +
      placementQuality +
      historicalReliability +
      easeOfSubmission
  );

  return {
    score,
    reasons,
    breakdown: {
      topicalRelevance,
      audienceRelevance,
      editorialQuality,
      placementQuality,
      historicalReliability,
      easeOfSubmission,
    },
  };
}
