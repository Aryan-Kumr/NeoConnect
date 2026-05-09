"use client";

import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/lib/auth-context";
import {
  LayoutDashboard, Inbox, FileText, Send, Globe, BarChart3,
  Users, Vote, LogOut, ChevronDown, AlertTriangle, Menu, X,
} from "lucide-react";
import { cn } from "@/lib/utils";

const NAV = {
  staff: [
    { href: "/submit", label: "Submit Case", icon: Send },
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

const ROLE_COLORS: Record<string, string> = {
  staff: "text-text-muted",
  secretariat: "text-warn",
  casemanager: "text-accent",
  admin: "text-info",
};

const ROLE_LABELS: Record<string, string> = {
  staff: "Staff",
  secretariat: "Secretariat",
  casemanager: "Case Manager",
  admin: "Admin (IT)",
};

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const { user, loading, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (!loading && !user) router.replace("/auth/login");
  }, [user, loading, router]);

  if (loading || !user) return (
    <div className="flex h-screen items-center justify-center bg-bg">
      <div className="font-mono text-accent text-lg animate-pulse">Loading…</div>
    </div>
  );

  const navItems = NAV[user.role] || NAV.staff;

  const SidebarContent = () => (
    <>
      {/* Logo */}
      <div className="px-5 py-6 border-b border-border">
        <div className="font-mono text-xl font-bold text-accent">
          NEO<span className="text-text-primary">CONNECT</span>
        </div>
        <div className="text-[9px] text-text-faint uppercase tracking-[2px] mt-0.5">
          Staff Feedback Platform
        </div>
      </div>

      {/* Nav */}
      <nav className="py-3 flex-1">
        <div className="px-5 py-2 text-[9px] font-bold text-text-faint uppercase tracking-[2px]">
          Navigation
        </div>
        {navItems.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || (href !== "/" && pathname.startsWith(href));
          return (
            <Link key={href} href={href} onClick={() => setMobileOpen(false)}>
              <div className={cn("nav-item", active && "nav-item-active")}>
                <Icon size={14} />
                {label}
              </div>
            </Link>
          );
        })}
      </nav>

      {/* User section */}
      <div className="border-t border-border p-4">
        <div className="text-[9px] text-text-faint uppercase tracking-[2px] mb-2">Signed in as</div>
        <div className="flex items-center justify-between">
          <div>
            <div className="text-[13px] font-semibold">{user.name}</div>
            <div className={cn("text-[10px] font-bold uppercase tracking-wide", ROLE_COLORS[user.role])}>
              {ROLE_LABELS[user.role]}
            </div>
            <div className="text-[10px] text-text-faint">{user.department}</div>
          </div>
          <button
            onClick={logout}
            className="btn-ghost btn-sm"
            title="Sign out"
          >
            <LogOut size={13} />
          </button>
        </div>
      </div>
    </>
  );

  return (
    <div className="flex h-screen bg-bg overflow-hidden">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex flex-col w-56 bg-surface border-r border-border flex-shrink-0 sticky top-0">
        <SidebarContent />
      </aside>

      {/* Mobile sidebar overlay */}
      {mobileOpen && (
        <div className="md:hidden fixed inset-0 z-50 flex">
          <div className="fixed inset-0 bg-black/60" onClick={() => setMobileOpen(false)} />
          <aside className="relative w-56 bg-surface border-r border-border flex flex-col z-10">
            <SidebarContent />
          </aside>
        </div>
      )}

      {/* Main */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Topbar */}
        <header className="flex items-center justify-between px-6 py-4 border-b border-border bg-bg/95 backdrop-blur-sm sticky top-0 z-10">
          <div className="flex items-center gap-3">
            <button className="md:hidden btn-ghost btn-sm" onClick={() => setMobileOpen(true)}>
              <Menu size={16} />
            </button>
            <div>
              <div className="text-[15px] font-bold">
                {navItems.find((n) => pathname.startsWith(n.href))?.label || "NeoConnect"}
              </div>
            </div>
          </div>

          {/* Escalation alert badge */}
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-mono text-text-faint bg-surface border border-border px-2 py-1 rounded">
              {user.email}
            </span>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
