"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  X,
} from "lucide-react";
import { SIDEBAR_NAV_GROUPS } from "@/config/navigation";
import { useAppContext } from "@/components/providers/app-provider";
import { BrandLogo } from "@/components/ui/brand-logo";
import { cn } from "@/lib/utils";

export function AppSidebar() {
  const pathname = usePathname();
  const {
    sidebarCollapsed,
    setSidebarCollapsed,
    mobileNavOpen,
    setMobileNavOpen,
  } = useAppContext();

  const findActiveGroupId = () => {
    for (const group of SIDEBAR_NAV_GROUPS) {
      if (
        group.items.some(
          (item) =>
            pathname === item.href || pathname.startsWith(`${item.href}/`)
        )
      ) {
        return group.id;
      }
    }
    return "overview";
  };

  const activeGroupId = findActiveGroupId();

  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({});

  const toggleGroup = (id: string) => {
    setOpenGroups((prev) => {
      const current = prev[id] ?? id === activeGroupId;
      return { ...prev, [id]: !current };
    });
  };

  const renderSidebarContent = (isMobile: boolean) => {
    const collapsed = !isMobile && sidebarCollapsed;

    return (
      <div className="flex h-full flex-col bg-sidebar text-sidebar-foreground">
        {/* Brand Header */}
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-sidebar-border px-4">
          <Link
            href="/dashboard"
            onClick={() => isMobile && setMobileNavOpen(false)}
            className="flex items-center overflow-hidden"
          >
            <BrandLogo collapsed={collapsed} />
          </Link>

          {isMobile ? (
            <button
              type="button"
              onClick={() => setMobileNavOpen(false)}
              aria-label="Close navigation menu"
              className="rounded-md p-1.5 text-sidebar-muted hover:bg-sidebar-hover hover:text-foreground"
            >
              <X className="h-5 w-5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              className="hidden rounded-md p-1.5 text-sidebar-muted transition hover:bg-sidebar-hover hover:text-foreground lg:inline-flex"
            >
              {collapsed ? (
                <ChevronRight className="h-4 w-4" />
              ) : (
                <ChevronLeft className="h-4 w-4" />
              )}
            </button>
          )}
        </div>

        {/* Navigation Groups */}
        <nav
          aria-label="Primary navigation"
          className="flex-1 space-y-1 overflow-y-auto px-2.5 py-4"
        >
          {SIDEBAR_NAV_GROUPS.map((group) => {
            const isOpen =
              collapsed || (openGroups[group.id] ?? group.id === activeGroupId);

            return (
              <div key={group.id} className="pb-1">
                {!collapsed ? (
                  <button
                    type="button"
                    onClick={() => toggleGroup(group.id)}
                    className="flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-[11px] font-semibold tracking-wider text-sidebar-muted transition hover:text-sidebar-foreground"
                  >
                    <span>{group.label}</span>
                    <ChevronDown
                      className={cn(
                        "h-3.5 w-3.5 transition-transform duration-150",
                        !isOpen && "-rotate-90"
                      )}
                    />
                  </button>
                ) : (
                  <div className="my-2 border-t border-sidebar-border" />
                )}

                {isOpen && (
                  <ul className="mt-1 space-y-0.5">
                    {group.items.map((item) => {
                      const Icon = item.icon;
                      const isActive =
                        pathname === item.href ||
                        (item.href !== "/settings" &&
                          pathname.startsWith(`${item.href}/`));

                      return (
                        <li key={item.href}>
                          <Link
                            href={item.href}
                            title={collapsed ? item.label : undefined}
                            onClick={() => isMobile && setMobileNavOpen(false)}
                            className={cn(
                              "flex items-center gap-2.5 rounded-md px-2.5 py-2 text-[13px] font-medium transition-colors",
                              collapsed && "justify-center px-2",
                              isActive
                                ? "bg-sidebar-active text-sidebar-active-foreground"
                                : "text-sidebar-foreground hover:bg-sidebar-hover hover:text-foreground"
                            )}
                          >
                            <Icon className="h-4 w-4 shrink-0" />
                            {!collapsed && (
                              <span className="truncate">{item.label}</span>
                            )}
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            );
          })}
        </nav>

        {/* Super Admin / Workspace Footer */}
        <div className="shrink-0 border-t border-sidebar-border p-3">
          <Link
            href="/admin"
            onClick={() => isMobile && setMobileNavOpen(false)}
            className={cn(
              "flex items-center gap-2.5 rounded-md px-2.5 py-2 text-[13px] font-medium text-sidebar-muted transition hover:bg-sidebar-hover hover:text-foreground",
              collapsed && "justify-center px-2"
            )}
            title={collapsed ? "Super Admin" : undefined}
          >
            <ShieldCheck className="h-4 w-4 shrink-0" />
            {!collapsed && <span>Super Admin</span>}
          </Link>
        </div>
      </div>
    );
  };

  return (
    <>
      {/* Desktop Sticky Sidebar */}
      <aside
        className={cn(
          "hidden shrink-0 border-r border-sidebar-border lg:sticky lg:top-0 lg:block lg:h-screen transition-all duration-200",
          sidebarCollapsed ? "lg:w-[68px]" : "lg:w-[252px]"
        )}
      >
        {renderSidebarContent(false)}
      </aside>

      {/* Mobile Off-Canvas Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setMobileNavOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 h-full w-[268px] max-w-[85vw] shadow-xl">
            {renderSidebarContent(true)}
          </aside>
        </div>
      )}
    </>
  );
}
