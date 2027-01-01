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
  DashboardMetrics,
  DateRangePreset,
  NotificationItem,
  ProjectSummary,
  WorkspaceSummary,
} from "@/types/database";

type Theme = "light" | "dark";

interface BootstrapResponse {
  authenticated: boolean;
  configured?: boolean;
  workspaces?: WorkspaceSummary[];
  projects?: ProjectSummary[];
  notifications?: NotificationItem[];
  dashboardMetrics?: DashboardMetrics | null;
}

interface AppContextValue {
  theme: Theme;
  toggleTheme: () => void;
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

  const { data: bootstrap } = useQuery<BootstrapResponse>({
    queryKey: ["workspace-bootstrap", activeProjectId],
    queryFn: async () => {
      const res = await fetch(
        `/api/workspace/bootstrap?projectId=${encodeURIComponent(activeProjectId)}`
      );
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
    if (isAuthenticated) {
      return bootstrap?.projects ?? [];
    }
    return DEMO_PROJECTS;
  }, [isAuthenticated, bootstrap]);

  const notifications = useMemo(() => {
    if (isAuthenticated) {
      return bootstrap?.notifications ?? [];
    }
    return DEMO_NOTIFICATIONS;
  }, [isAuthenticated, bootstrap]);

  const dashboardMetrics = useMemo(() => {
    if (isAuthenticated && bootstrap?.dashboardMetrics) {
      return bootstrap.dashboardMetrics;
    }
    return DEMO_DASHBOARD_METRICS;
  }, [isAuthenticated, bootstrap]);

  const value = useMemo<AppContextValue>(
    () => ({
      theme,
      toggleTheme,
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
