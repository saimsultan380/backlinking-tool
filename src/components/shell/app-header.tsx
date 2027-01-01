"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  ChevronRight,
  Coins,
  Command,
  FolderKanban,
  HelpCircle,
  LogOut,
  Menu,
  Moon,
  Search,
  Sun,
  User,
} from "lucide-react";
import { useAppContext } from "@/components/providers/app-provider";
import { SIDEBAR_NAV_GROUPS } from "@/config/navigation";
import { formatNumber } from "@/lib/utils";

export function AppHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const {
    theme,
    toggleTheme,
    activeWorkspace,
    projects,
    activeProjectId,
    setActiveProjectId,
    notifications: contextNotifications,
    dashboardMetrics,
    setMobileNavOpen,
  } = useAppContext();

  const [readIds, setReadIds] = useState<Record<string, boolean>>({});
  const notifications = contextNotifications.map((n) => ({
    ...n,
    isRead: n.isRead || Boolean(readIds[n.id]),
  }));
  const [notifOpen, setNotifOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [commandQuery, setCommandQuery] = useState("");

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const allNavItems = useMemo(
    () => SIDEBAR_NAV_GROUPS.flatMap((g) => g.items),
    []
  );

  const filteredCommands = useMemo(() => {
    const q = commandQuery.trim().toLowerCase();
    if (!q) return allNavItems.slice(0, 8);
    return allNavItems.filter((item) =>
      item.label.toLowerCase().includes(q)
    );
  }, [allNavItems, commandQuery]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCommandOpen((prev) => !prev);
      } else if (e.key === "Escape") {
        setCommandOpen(false);
        setNotifOpen(false);
        setUserMenuOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const currentRouteLabel = useMemo(() => {
    const found = allNavItems.find(
      (item) =>
        pathname === item.href ||
        (item.href !== "/settings" && pathname.startsWith(`${item.href}/`))
    );
    return found?.label ?? "Workspace";
  }, [allNavItems, pathname]);

  const markAllRead = () => {
    const next: Record<string, boolean> = {};
    for (const n of notifications) next[n.id] = true;
    setReadIds((prev) => ({ ...prev, ...next }));
  };

  return (
    <>
      <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-3 border-b border-border bg-card px-4 sm:px-6">
        {/* Left: Mobile Trigger + Project Switcher + Breadcrumb */}
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileNavOpen(true)}
            aria-label="Open navigation menu"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border text-muted-foreground hover:bg-muted hover:text-foreground lg:hidden"
          >
            <Menu className="h-4 w-4" />
          </button>

          {/* Project Switcher */}
          <div className="relative flex items-center">
            <FolderKanban className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-muted-foreground" />
            <select
              aria-label="Select project"
              value={activeProjectId}
              onChange={(e) => setActiveProjectId(e.target.value)}
              className="h-9 max-w-[180px] rounded-lg border border-border bg-background pr-7 pl-8 text-[13px] font-medium text-foreground outline-none transition focus:border-primary sm:max-w-[220px]"
            >
              <option value="all">All Projects ({projects.length})</option>
              {projects.map((project) => (
                <option key={project.id} value={project.id}>
                  {project.normalizedDomain}
                </option>
              ))}
            </select>
          </div>

          {/* Breadcrumb */}
          <nav
            aria-label="Breadcrumb"
            className="hidden items-center gap-1.5 text-[13px] text-muted-foreground md:flex"
          >
            <span className="truncate max-w-[140px]">
              {activeWorkspace.name}
            </span>
            <ChevronRight className="h-3.5 w-3.5 shrink-0" />
            <span className="font-medium text-foreground">
              {currentRouteLabel}
            </span>
          </nav>
        </div>

        {/* Right: Search, Credits, Theme, Notifications, Profile */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setCommandOpen(true)}
            className="hidden h-9 items-center gap-2 rounded-lg border border-border bg-background px-3 text-[13px] text-muted-foreground transition hover:border-input hover:text-foreground md:inline-flex"
          >
            <Search className="h-3.5 w-3.5" />
            <span>Search...</span>
            <kbd className="ml-2 inline-flex items-center gap-0.5 rounded border border-border bg-card px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
              <Command className="h-2.5 w-2.5" />K
            </kbd>
          </button>

          {/* Credit Balance */}
          <Link
            href="/settings/billing"
            className="hidden h-9 items-center gap-1.5 rounded-lg border border-border bg-background px-2.5 text-[12px] font-medium text-foreground transition hover:bg-muted sm:inline-flex"
            title="Available Credits"
          >
            <Coins className="h-3.5 w-3.5 text-primary" />
            <span className="tabular-nums">
              {formatNumber(dashboardMetrics.availableCredits)}
            </span>
            <span className="text-muted-foreground">credits</span>
          </Link>

          {/* Theme Toggle */}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-background text-muted-foreground transition hover:bg-muted hover:text-foreground"
          >
            {theme === "light" ? (
              <Moon className="h-4 w-4" />
            ) : (
              <Sun className="h-4 w-4" />
            )}
          </button>

          {/* Notifications */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setNotifOpen((prev) => !prev);
                setUserMenuOpen(false);
              }}
              aria-label="Notifications"
              className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-background text-muted-foreground transition hover:bg-muted hover:text-foreground"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-destructive" />
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 mt-2 w-[320px] max-w-[90vw] rounded-xl border border-border bg-popover p-3 shadow-lg">
                <div className="flex items-center justify-between border-b border-divider pb-2">
                  <span className="text-[13px] font-semibold text-foreground">
                    Notifications ({unreadCount})
                  </span>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={markAllRead}
                      className="text-[12px] font-medium text-primary hover:underline"
                    >
                      Mark all read
                    </button>
                  )}
                </div>
                <div className="mt-2 max-h-[280px] space-y-2 overflow-y-auto">
                  {notifications.map((n) => (
                    <Link
                      key={n.id}
                      href={n.actionUrl ?? "/dashboard"}
                      onClick={() => setNotifOpen(false)}
                      className="block rounded-lg border border-transparent p-2 transition hover:border-border hover:bg-muted/60"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[12px] font-medium text-foreground">
                          {n.title}
                        </span>
                        {!n.isRead && (
                          <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                        )}
                      </div>
                      <p className="mt-0.5 text-[12px] text-muted-foreground">
                        {n.message}
                      </p>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Help */}
          <Link
            href="/support"
            aria-label="Help and Support"
            className="hidden h-9 w-9 items-center justify-center rounded-lg border border-border bg-background text-muted-foreground transition hover:bg-muted hover:text-foreground sm:inline-flex"
          >
            <HelpCircle className="h-4 w-4" />
          </Link>

          {/* User Profile Menu */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setUserMenuOpen((prev) => !prev);
                setNotifOpen(false);
              }}
              aria-label="Account menu"
              className="flex h-9 items-center gap-2 rounded-lg border border-border bg-background px-2 text-[13px] font-medium text-foreground transition hover:bg-muted"
            >
              <span className="flex h-6 w-6 items-center justify-center rounded-md bg-primary text-[11px] font-semibold text-white">
                AC
              </span>
              <span className="hidden max-w-[100px] truncate xl:inline">
                Apex Codester
              </span>
            </button>

            {userMenuOpen && (
              <div className="absolute right-0 mt-2 w-56 rounded-xl border border-border bg-popover p-1.5 shadow-lg">
                <div className="border-b border-divider px-2.5 py-2">
                  <p className="text-[13px] font-medium text-foreground">
                    {activeWorkspace.name}
                  </p>
                  <p className="text-[11px] capitalize text-muted-foreground">
                    {activeWorkspace.planTier} Plan • {activeWorkspace.role.replace(/_/g, " ")}
                  </p>
                </div>
                <div className="py-1">
                  <Link
                    href="/settings"
                    onClick={() => setUserMenuOpen(false)}
                    className="flex items-center gap-2 rounded-md px-2.5 py-1.5 text-[13px] text-foreground hover:bg-muted"
                  >
                    <User className="h-3.5 w-3.5 text-muted-foreground" />
                    Workspace Settings
                  </Link>
                  <Link
                    href="/login"
                    onClick={() => setUserMenuOpen(false)}
                    className="flex items-center gap-2 rounded-md px-2.5 py-1.5 text-[13px] text-destructive hover:bg-destructive-bg"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Sign Out / Switch Account
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Command Menu Modal */}
      {commandOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 px-4 pt-20">
          <div className="w-full max-w-lg rounded-xl border border-border bg-popover shadow-xl">
            <div className="flex items-center gap-2 border-b border-divider px-3.5 py-2.5">
              <Search className="h-4 w-4 text-muted-foreground" />
              <input
                autoFocus
                value={commandQuery}
                onChange={(e) => setCommandQuery(e.target.value)}
                placeholder="Jump to module (e.g. Backlink Database, Indexing, Campaigns)..."
                className="w-full bg-transparent text-[14px] text-foreground outline-none placeholder:text-muted-foreground"
              />
              <button
                type="button"
                onClick={() => setCommandOpen(false)}
                className="rounded border border-border px-1.5 py-0.5 text-[11px] text-muted-foreground"
              >
                ESC
              </button>
            </div>
            <div className="max-h-72 overflow-y-auto p-2">
              {filteredCommands.length === 0 ? (
                <p className="py-6 text-center text-[13px] text-muted-foreground">
                  No matching modules found.
                </p>
              ) : (
                filteredCommands.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.href}
                      type="button"
                      onClick={() => {
                        setCommandOpen(false);
                        setCommandQuery("");
                        router.push(item.href);
                      }}
                      className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[13px] font-medium text-foreground transition hover:bg-muted"
                    >
                      <Icon className="h-4 w-4 text-muted-foreground" />
                      <span>{item.label}</span>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
