import type { LucideIcon } from "lucide-react";
import {
  Activity,
  BarChart3,
  Bot,
  Briefcase,
  CheckCircle2,
  Coins,
  Compass,
  CreditCard,
  Database,
  FileBarChart,
  FileCheck2,
  FileText,
  FolderKanban,
  Globe,
  HelpCircle,
  History,
  KeyRound,
  LayoutDashboard,
  Link2,
  Link2Off,
  ListChecks,
  Mail,
  Plug,
  Radar,
  SearchCheck,
  Send,
  Settings,
  ShieldAlert,
  Sparkles,
  Tag,
  UploadCloud,
  Users,
  Wrench,
} from "lucide-react";

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  badge?: string;
}

export interface NavGroup {
  id: string;
  label: string;
  items: NavItem[];
}

export const SIDEBAR_NAV_GROUPS: NavGroup[] = [
  {
    id: "overview",
    label: "OVERVIEW",
    items: [
      { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
      { label: "Projects", href: "/projects", icon: FolderKanban },
      { label: "Activity", href: "/activity", icon: Activity },
    ],
  },
  {
    id: "link-building",
    label: "LINK BUILDING",
    items: [
      { label: "Backlink Database", href: "/database", icon: Database },
      { label: "Opportunity Finder", href: "/opportunities", icon: Compass },
      { label: "Link Builder", href: "/builder", icon: Sparkles },
      { label: "Campaigns", href: "/campaigns", icon: ListChecks },
      { label: "Publishing Accounts", href: "/publishing", icon: UploadCloud },
      { label: "Browser Assistant", href: "/browser-assistant", icon: Bot },
      { label: "Content Library", href: "/content", icon: FileText },
      { label: "Outreach", href: "/outreach", icon: Mail },
    ],
  },
  {
    id: "indexing",
    label: "INDEXING",
    items: [
      { label: "Submit URLs", href: "/indexing/submit", icon: Send },
      { label: "Bulk Indexing", href: "/indexing/bulk", icon: UploadCloud },
      { label: "Index Checker", href: "/indexing/checker", icon: SearchCheck },
      { label: "Indexing History", href: "/indexing/history", icon: History },
      { label: "Indexability Audit", href: "/indexing/audit", icon: FileCheck2 },
    ],
  },
  {
    id: "monitoring",
    label: "MONITORING",
    items: [
      { label: "My Backlinks", href: "/monitoring/backlinks", icon: Link2 },
      { label: "Referring Domains", href: "/monitoring/domains", icon: Globe },
      { label: "Lost Backlinks", href: "/monitoring/lost", icon: Link2Off },
      { label: "Anchor Analysis", href: "/monitoring/anchors", icon: Tag },
      { label: "Competitors", href: "/monitoring/competitors", icon: Radar },
    ],
  },
  {
    id: "seo-tools",
    label: "SEO TOOLS",
    items: [
      { label: "Website Audit", href: "/tools/audit", icon: ShieldAlert },
      { label: "Keyword Tracking", href: "/tools/keywords", icon: BarChart3 },
      { label: "Domain Analysis", href: "/tools/domain", icon: CheckCircle2 },
      { label: "Technical SEO Tools", href: "/tools/technical", icon: Wrench },
    ],
  },
  {
    id: "agency",
    label: "AGENCY",
    items: [
      { label: "Clients", href: "/agency/clients", icon: Briefcase },
      { label: "Team Members", href: "/agency/team", icon: Users },
      { label: "Reports", href: "/agency/reports", icon: FileBarChart },
      { label: "API Access", href: "/agency/api", icon: KeyRound },
    ],
  },
  {
    id: "account",
    label: "ACCOUNT",
    items: [
      { label: "Subscription", href: "/settings/subscription", icon: CreditCard },
      { label: "Credits & Billing", href: "/settings/billing", icon: Coins },
      { label: "Integrations", href: "/settings/integrations", icon: Plug },
      { label: "Settings", href: "/settings", icon: Settings },
      { label: "Help & Support", href: "/support", icon: HelpCircle },
    ],
  },
];
