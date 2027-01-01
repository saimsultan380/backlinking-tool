"use client";

import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  QueryClient,
  QueryClientProvider,
  useQuery,
} from "@tanstack/react-query";
import {
  DEMO_DASHBOARD_METRICS,
  DEMO_NOTIFICATIONS,
  DEMO_PROJECTS,
  DEMO_WORKSPACES,
} from "@/lib/demo-fixtures";
import type {
  ActivityItem,
  BacklinkRow,
  CampaignRow,
  DashboardMetrics,
  DateRangePreset,
  NotificationItem,
  ProjectSummary,
  WorkspaceSummary,
} from "@/types/database";

type Theme = "light" | "dark";

interface ScopedBacklink extends BacklinkRow {
  projectId: string;
  createdAt: string;
}

interface ScopedIndexingUrl {
  id: string;
  project_id: string;
  google_index_status: string;
  technical_indexability: string;
}

interface BootstrapResponse {
  authenticated: boolean;
  configured?: boolean;
  workspaces?: WorkspaceSummary[];
  projects?: ProjectSummary[];
  notifications?: NotificationItem[];
  campaigns?: CampaignRow[];
  backlinks?: ScopedBacklink[];
  indexingUrls?: ScopedIndexingUrl[];
  availableCredits?: number;
  recentActivity?: ActivityItem[];
}

const EMPTY_METRICS: DashboardMetrics = {
  isDemo: false,
  totalBacklinks: 0,
  totalBacklinksChange: null,
  referringDomains: 0,
  newReferringDomains: 0,
  referringDomainsChange: null,
  verifiedLiveLinks: 0,
  livePercentage: 0,
  confirmedIndexedPages: 0,
  inspectionCoverage: 0,
  pendingChecks: 0,
  lostBacklinks: 0,
  lostBacklinksChange: null,
  activeCampaigns: 0,
  availableCredits: 0,
  growthSeries: [],
  indexingDistribution: [],
  newVsLostSeries: [],
  linkAttributes: [],
  campaigns: [],
  recentBacklinks: [],
  attentionRequired: [],
  recentActivity: [],
};

interface AppContextValue {
  theme: Theme;
  toggleTheme: () => void;
  isBootstrapping: boolean;
  isAuthenticated: boolean;
  workspaces: WorkspaceSummary[];
  activeWorkspace: WorkspaceSummary;
  setActiveWorkspaceId: (id: string) => void;
  projects: ProjectSummary[];
  activeProjectId: string | "all";
  setActiveProjectId: (id: string | "all") => void;
  notifications: NotificationItem[];
  dashboardMetrics: DashboardMetrics;
  dateRange: DateRangePreset;
  setDateRange: (range: DateRangePreset) => void;
  sidebarCollapsed: boolean;
  setSidebarCollapsed: (collapsed: boolean) => void;
  mobileNavOpen: boolean;
  setMobileNavOpen: (open: boolean) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

function AppStateProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<Theme>("light");
  const [activeWorkspaceId, setActiveWorkspaceId] = useState<string>(
    DEMO_WORKSPACES[0].id
  );
  const [activeProjectId, setActiveProjectId] = useState<string | "all">("all");
  const [dateRange, setDateRange] = useState<DateRangePreset>("30d");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const { data: bootstrap, isLoading: isBootstrapping } =
    useQuery<BootstrapResponse>({
      queryKey: ["workspace-bootstrap"],
      queryFn: async () => {
        const res = await fetch("/api/workspace/bootstrap");
        if (!res.ok) return { authenticated: false };
        return res.json();
      },
    });

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => {
      const next = prev === "light" ? "dark" : "light";
      window.localStorage.setItem("apexrank-theme", next);
      return next;
    });
  };

  const handleSidebarCollapse = (collapsed: boolean) => {
    setSidebarCollapsed(collapsed);
    window.localStorage.setItem(
      "apexrank-sidebar-collapsed",
      String(collapsed)
    );
  };

  const isAuthenticated = Boolean(bootstrap?.authenticated);

  const workspaces = useMemo(() => {
    if (isAuthenticated && bootstrap?.workspaces?.length) {
      return bootstrap.workspaces;
    }
    return DEMO_WORKSPACES;
  }, [isAuthenticated, bootstrap]);

  const activeWorkspace = useMemo(
    () =>
      workspaces.find((w) => w.id === activeWorkspaceId) ?? workspaces[0],
    [workspaces, activeWorkspaceId]
  );

  const projects = useMemo(() => {
    if (isBootstrapping) return [];
    if (isAuthenticated) {
      return bootstrap?.projects ?? [];
    }
    return DEMO_PROJECTS;
  }, [isBootstrapping, isAuthenticated, bootstrap]);

  const notifications = useMemo(() => {
    if (isBootstrapping) return [];
    if (isAuthenticated) {
      return bootstrap?.notifications ?? [];
    }
    return DEMO_NOTIFICATIONS;
  }, [isBootstrapping, isAuthenticated, bootstrap]);

  // Compute real workspace/project metrics in 0ms without re-fetching or flashing demo data
  const dashboardMetrics = useMemo<DashboardMetrics>(() => {
    if (isBootstrapping) {
      return EMPTY_METRICS;
    }
    if (!isAuthenticated) {
      return DEMO_DASHBOARD_METRICS;
    }

    const allCampaigns = bootstrap?.campaigns ?? [];
    const allBacklinks = bootstrap?.backlinks ?? [];
    const allIndexing = bootstrap?.indexingUrls ?? [];

    const campaigns =
      activeProjectId === "all"
        ? allCampaigns
        : allCampaigns.filter((c) => c.projectId === activeProjectId);

    const backlinks =
      activeProjectId === "all"
        ? allBacklinks
        : allBacklinks.filter((b) => b.projectId === activeProjectId);

    const indexing =
      activeProjectId === "all"
        ? allIndexing
        : allIndexing.filter((u) => u.project_id === activeProjectId);

    const totalBacklinks = backlinks.length;
    const referringDomains = new Set(backlinks.map((b) => b.sourceDomain)).size;
    const verifiedLiveLinks = backlinks.filter(
      (b) => b.liveStatus === "verified_live"
    ).length;
    const lostBacklinks = backlinks.filter(
      (b) =>
        b.liveStatus === "page_deleted" ||
        b.liveStatus === "link_missing" ||
        b.liveStatus === "broken_page"
    ).length;
    const pendingChecks = backlinks.filter(
      (b) => b.liveStatus === "pending" || b.liveStatus === "awaiting_approval"
    ).length;

    const confirmedIndexedPages = indexing.filter(
      (u) => u.google_index_status === "indexed_confirmed"
    ).length;

    const indexPoolTotal = Math.max(indexing.length, 0);
    const inspectedCount = indexing.filter(
      (u) =>
        u.google_index_status === "indexed_confirmed" ||
        u.google_index_status === "not_indexed_confirmed"
    ).length;

    return {
      isDemo: false,
      totalBacklinks,
      totalBacklinksChange: null,
      referringDomains,
      newReferringDomains: 0,
      referringDomainsChange: null,
      verifiedLiveLinks,
      livePercentage:
        totalBacklinks > 0
          ? Number(((verifiedLiveLinks / totalBacklinks) * 100).toFixed(1))
          : 0,
      confirmedIndexedPages,
      inspectionCoverage:
        indexPoolTotal > 0
          ? Number(((inspectedCount / indexPoolTotal) * 100).toFixed(1))
          : 0,
      pendingChecks,
      lostBacklinks,
      lostBacklinksChange: null,
      activeCampaigns: campaigns.filter((c) => c.status === "active").length,
      availableCredits: bootstrap?.availableCredits ?? 0,
      growthSeries: [],
      indexingDistribution: [
        {
          key: "indexed_confirmed",
          label: "Confirmed Indexed",
          count: confirmedIndexedPages,
          color: "var(--chart-green)",
        },
        {
          key: "not_indexed_confirmed",
          label: "Not Indexed",
          count: indexing.filter(
            (u) => u.google_index_status === "not_indexed_confirmed"
          ).length,
          color: "var(--chart-red)",
        },
        {
          key: "awaiting_inspection",
          label: "Pending Inspection",
          count: indexing.filter(
            (u) => u.google_index_status === "awaiting_inspection"
          ).length,
          color: "var(--chart-amber)",
        },
        {
          key: "unknown",
          label: "Unknown",
          count: indexing.filter((u) => u.google_index_status === "unknown")
            .length,
          color: "var(--chart-neutral)",
        },
        {
          key: "indexability_issue",
          label: "Technical Issues",
          count: indexing.filter(
            (u) => u.google_index_status === "indexability_issue"
          ).length,
          color: "var(--chart-indigo)",
        },
      ],
      newVsLostSeries: [],
      linkAttributes: [
        {
          label: "Follow Eligible",
          count: backlinks.filter((b) => b.linkAttribute === "follow_eligible")
            .length,
          color: "var(--chart-blue)",
        },
        {
          label: "Nofollow",
          count: backlinks.filter((b) => b.linkAttribute === "nofollow").length,
          color: "var(--chart-teal)",
        },
        {
          label: "UGC",
          count: backlinks.filter((b) => b.linkAttribute === "ugc").length,
          color: "var(--chart-indigo)",
        },
        {
          label: "Sponsored",
          count: backlinks.filter((b) => b.linkAttribute === "sponsored")
            .length,
          color: "var(--chart-amber)",
        },
        {
          label: "Other",
          count: backlinks.filter((b) => b.linkAttribute === "other").length,
          color: "var(--chart-neutral)",
        },
      ],
      campaigns: campaigns.slice(0, 10),
      recentBacklinks: backlinks.slice(0, 10),
      attentionRequired:
        projects.length === 0
          ? [
              {
                id: "att-empty-proj",
                title: "Add your first website project",
                description:
                  "Create a website project to start tracking backlinks and indexability.",
                severity: "info",
                href: "/projects",
                timestamp: "Setup",
              },
            ]
          : [],
      recentActivity: bootstrap?.recentActivity ?? [],
    };
  }, [isBootstrapping, isAuthenticated, bootstrap, activeProjectId, projects.length]);

  const value = useMemo<AppContextValue>(
    () => ({
      theme,
      toggleTheme,
      isBootstrapping,
      isAuthenticated,
      workspaces,
      activeWorkspace,
      setActiveWorkspaceId,
      projects,
      activeProjectId,
      setActiveProjectId,
      notifications,
      dashboardMetrics,
      dateRange,
      setDateRange,
      sidebarCollapsed,
      setSidebarCollapsed: handleSidebarCollapse,
      mobileNavOpen,
      setMobileNavOpen,
    }),
    [
      theme,
      isBootstrapping,
      isAuthenticated,
      workspaces,
      activeWorkspace,
      projects,
      activeProjectId,
      notifications,
      dashboardMetrics,
      dateRange,
      sidebarCollapsed,
      mobileNavOpen,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30_000,
            refetchOnWindowFocus: false,
          },
        },
      })
  );

  return (
    <QueryClientProvider client={queryClient}>
      <AppStateProvider>{children}</AppStateProvider>
    </QueryClientProvider>
  );
}

export function useAppContext() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error("useAppContext must be used inside AppProvider");
  }
  return ctx;
}
