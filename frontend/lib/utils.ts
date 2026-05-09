import { clsx, type ClassValue } from "clsx";

export function cn(...inputs: ClassValue[]) {
  return clsx(inputs);
}

export function statusBadgeClass(status: string) {
  const map: Record<string, string> = {
    New: "badge-new",
    Assigned: "badge-assigned",
    "In Progress": "badge-inprogress",
    Pending: "badge-pending",
    Resolved: "badge-resolved",
    Escalated: "badge-escalated",
  };
  return map[status] || "badge-new";
}

export function severityClass(sev: string) {
  return { Low: "sev-low", Medium: "sev-medium", High: "sev-high" }[sev] || "sev-low";
}

export function formatDate(d: string | Date) {
  if (!d) return "—";
  return new Date(d).toLocaleDateString("en-GB", {
    day: "numeric", month: "short", year: "numeric",
  });
}

export function workingDaysBetween(start: Date, end: Date) {
  let count = 0;
  const cur = new Date(start);
  while (cur <= end) {
    const day = cur.getDay();
    if (day !== 0 && day !== 6) count++;
    cur.setDate(cur.getDate() + 1);
  }
  return count;
}

export function daysOpen(createdAt: string) {
  return Math.floor((Date.now() - new Date(createdAt).getTime()) / 86400000);
}
