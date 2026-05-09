"use client";

import { Menu } from "lucide-react";
import { usePathname } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { NAV_BY_ROLE } from "./Sidebar";

interface TopbarProps {
  onOpenSidebar: () => void;
}

/**
 * Topbar — the top navigation bar inside the app shell.
 * Shows a hamburger on mobile and the current page title + user email.
 */
export function Topbar({ onOpenSidebar }: TopbarProps) {
  const pathname = usePathname();
  const { user } = useAuth();

  const navItems = user ? NAV_BY_ROLE[user.role] || NAV_BY_ROLE.staff : [];
  const currentLabel =
    navItems.find(
      (n) => n.href === pathname || (n.href !== "/" && pathname.startsWith(n.href))
    )?.label || "NeoConnect";

  return (
    <header className="flex items-center justify-between px-6 py-3.5 border-b border-border bg-bg/95 backdrop-blur-sm sticky top-0 z-10">
      <div className="flex items-center gap-3">
        <button
          className="md:hidden p-1.5 rounded-md text-text-muted hover:text-text-primary hover:bg-surface-alt transition-colors"
          onClick={onOpenSidebar}
          aria-label="Open navigation"
        >
          <Menu size={18} />
        </button>
        <h1 className="text-[15px] font-bold">{currentLabel}</h1>
      </div>

      {user && (
        <span className="font-mono text-[10px] text-text-faint hidden sm:block">
          {user.email}
        </span>
      )}
    </header>
  );
}
