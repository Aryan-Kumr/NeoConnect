"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Inbox,
  FileText,
  Send,
  Globe,
  BarChart3,
  Users,
  Vote,
  LogOut,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/lib/auth-context";

interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
}

const NAV_BY_ROLE: Record<string, NavItem[]> = {
  staff: [
    { href: "/submit", label: "Submit Case", icon: Send },
    { href: "/cases", label: "My Cases", icon: FileText },
    { href: "/hub", label: "Public Hub", icon: Globe },
    { href: "/polls", label: "Polls", icon: Vote },
  ],
  secretariat: [
    { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/cases", label: "Case Inbox", icon: Inbox },
    { href: "/hub", label: "Public Hub", icon: Globe },
    { href: "/polls", label: "Polls", icon: Vote },
    { href: "/analytics", label: "Analytics", icon: BarChart3 },
  ],
  casemanager: [
    { href: "/cases", label: "My Cases", icon: FileText },
    { href: "/hub", label: "Public Hub", icon: Globe },
    { href: "/polls", label: "Polls", icon: Vote },
  ],
  admin: [
    { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/cases", label: "All Cases", icon: Inbox },
    { href: "/admin", label: "Users", icon: Users },
    { href: "/analytics", label: "Analytics", icon: BarChart3 },
    { href: "/hub", label: "Public Hub", icon: Globe },
    { href: "/polls", label: "Polls", icon: Vote },
  ],
};

const ROLE_LABELS: Record<string, string> = {
  staff: "Staff",
  secretariat: "Secretariat",
  casemanager: "Case Manager",
  admin: "Admin (IT)",
};

const ROLE_COLORS: Record<string, string> = {
  staff: "text-text-muted",
  secretariat: "text-warn",
  casemanager: "text-accent",
  admin: "text-info",
};

interface SidebarProps {
  /** Called when a nav link is clicked — used by mobile drawer to close itself. */
  onNavigate?: () => void;
}

export function Sidebar({ onNavigate }: SidebarProps) {
  const pathname = usePathname();
  const { user, logout } = useAuth();

  if (!user) return null;

  const navItems = NAV_BY_ROLE[user.role] || NAV_BY_ROLE.staff;

  return (
    <div className="flex flex-col h-full">
      {/* Brand */}
      <div className="px-5 py-5 border-b border-border">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-md bg-accent grid place-items-center text-white font-mono font-bold text-[12px] shadow-[inset_0_1px_0_0_rgba(255,255,255,0.15),0_1px_2px_0_rgba(0,0,0,0.4)]">
            N
          </div>
          <div className="min-w-0">
            <div className="text-[14px] font-semibold tracking-tight leading-none">
              NeoConnect
            </div>
            <div className="text-[10.5px] text-text-faint mt-1 leading-none">
              Staff feedback
            </div>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 py-3 overflow-y-auto" aria-label="Primary">
        <div className="px-5 py-2 text-[10.5px] font-medium text-text-faint">
          Navigation
        </div>
        <ul>
          {navItems.map(({ href, label, icon: Icon }) => {
            const isActive =
              pathname === href || (href !== "/" && pathname.startsWith(href));
            return (
              <li key={href}>
                <Link
                  href={href}
                  onClick={onNavigate}
                  className={cn(
                    "flex items-center gap-2.5 px-5 py-2 text-[13px] font-medium transition-colors relative",
                    isActive
                      ? "text-text-primary bg-surface-alt before:absolute before:left-0 before:top-1.5 before:bottom-1.5 before:w-[2px] before:bg-accent before:rounded-r"
                      : "text-text-secondary hover:text-text-primary hover:bg-surface-alt"
                  )}
                  aria-current={isActive ? "page" : undefined}
                >
                  <Icon size={14} className={isActive ? "text-accent" : "text-text-faint"} />
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* User card */}
      <div className="border-t border-border p-4">
        <div className="text-[9px] text-text-faint uppercase tracking-[2px] mb-2">
          Signed in as
        </div>
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="text-[13px] font-semibold truncate">{user.name}</div>
            <div
              className={cn(
                "text-[10px] font-bold uppercase tracking-wide",
                ROLE_COLORS[user.role]
              )}
            >
              {ROLE_LABELS[user.role]}
            </div>
            <div className="text-[10px] text-text-faint">{user.department}</div>
          </div>
          <button
            onClick={logout}
            className="flex-shrink-0 p-2 rounded-md text-text-muted hover:text-text-primary hover:bg-surface-alt transition-colors"
            title="Sign out"
            aria-label="Sign out"
          >
            <LogOut size={14} />
          </button>
        </div>
      </div>
    </div>
  );
}

export { NAV_BY_ROLE, ROLE_LABELS };
