export interface BacklinkCategory {
  id: string;
  name: string;
  slug: string;
  sortOrder: number;
}

export interface BacklinkOpportunity {
  id: string;
  platformName: string;
  platformDomain: string;
  homepageUrl: string;
  submissionUrl: string | null;
  categoryId: string | null;
  categoryName: string;
  categorySlug: string;
  country: string | null;
  language: string | null;
  domainRating: number | null;
  domainAuthority: number | null;
  estimatedTraffic: number | null;
  metricProvider: string | null;
  metricCollectedAt: string | null;
  expectedLinkAttribute: string;
  isFree: boolean;
  estimatedCost: string | null;
  difficulty: string;
  apiSupported: boolean;
  registrationRequired: boolean;
  emailVerificationRequired: boolean;
  manualApprovalRequired: boolean;
  availabilityStatus: string;
  submissionInstructions: string | null;
  platformRules: string | null;
  lastValidatedAt: string | null;
  isFavourite: boolean;
}

export interface OpportunitiesQueryResponse {
  items: BacklinkOpportunity[];
  total: number;
  page: number;
  pageSize: number;
  categories: BacklinkCategory[];
  stats: {
    totalOpportunities: number;
    activeOpportunities: number;
    totalCategories: number;
    savedCount: number;
  };
}
