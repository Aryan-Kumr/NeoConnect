"use client";

import { useEffect, useState } from "react";
import AppLayout from "@/components/layout/AppLayout";
import { analyticsApi, casesApi } from "@/lib/api";
import { formatDate, statusBadgeClass, severityClass } from "@/lib/utils";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from "recharts";
import { AlertTriangle, TrendingUp, Clock, CheckCircle } from "lucide-react";
import toast from "react-hot-toast";

const COLORS = {
  accent: "#00e5a0", danger: "#ff4d6d", warn: "#ffb347", info: "#4d9fff",
};

export default function DashboardPage() {
  const [overview, setOverview] = useState<any>(null);
  const [hotspots, setHotspots] = useState<any[]>([]);
  const [atRisk, setAtRisk] = useState<any[]>([]);
  const [recentCases, setRecentCases] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      analyticsApi.overview(),
      analyticsApi.hotspots(),
      analyticsApi.escalationRisk(),
      casesApi.list({ limit: 6 }),
    ])
      .then(([ov, hs, ar, cases]) => {
        setOverview(ov.data);
        setHotspots(hs.data);
        setAtRisk(ar.data);
        setRecentCases(cases.data.cases);
      })
      .catch(() => toast.error("Failed to load dashboard"))
      .finally(() => setLoading(false));
  }, []);

if (loading) return <div className="text-text-muted animate-pulse p-8">Loading dashboard…</div>;

  const deptData = overview?.byDepartment?.slice(0, 8).map((d: any) => ({
    name: d._id?.length > 10 ? d._id.slice(0, 10) + "…" : d._id,
    count: d.count,
  })) || [];

  const catData = overview?.byCategory?.map((d: any) => ({ name: d._id, count: d.count })) || [];

  const stats = [
    { label: "Total Cases", value: overview?.total || 0, color: "info", icon: TrendingUp },
    { label: "Escalated", value: overview?.escalated || 0, color: "danger", icon: AlertTriangle },
    { label: "Resolved", value: overview?.resolved || 0, color: "accent", icon: CheckCircle },
    { label: "Avg Resolution", value: `${overview?.avgResolutionDays || 0}d`, color: "warn", icon: Clock },
  ];

  return (
    <div>
      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {stats.map(({ label, value, color, icon: Icon }) => (
          <div key={label} className="card relative overflow-hidden">
            <div className={`absolute top-0 left-0 right-0 h-0.5 bg-${color}`} />
            <div className={`text-2xl font-bold font-mono text-${color} mb-1`}>{value}</div>
            <div className="text-[11px] text-text-muted uppercase tracking-widest">{label}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
        {/* Cases by Dept */}
        <div className="card">
          <div className="text-[13px] font-bold mb-4">Cases by Department</div>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={deptData} layout="vertical">
              <XAxis type="number" tick={{ fill: "#4a5168", fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis type="category" dataKey="name" tick={{ fill: "#8891a8", fontSize: 11 }} axisLine={false} tickLine={false} width={80} />
              <Tooltip
                contentStyle={{ background: "#11141c", border: "1px solid #1e2433", borderRadius: 6, fontSize: 12, color: "#e8eaf0" }}
                cursor={{ fill: "rgba(255,255,255,0.03)" }}
              />
              <Bar dataKey="count" radius={[0, 4, 4, 0]}>
                {deptData.map((_, i) => (
                  <Cell key={i} fill={i < 2 ? COLORS.danger : i < 4 ? COLORS.warn : COLORS.accent} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Cases by Category */}
        <div className="card">
          <div className="text-[13px] font-bold mb-4">Cases by Category</div>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={catData}>
              <XAxis dataKey="name" tick={{ fill: "#8891a8", fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: "#4a5168", fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={{ background: "#11141c", border: "1px solid #1e2433", borderRadius: 6, fontSize: 12, color: "#e8eaf0" }}
                cursor={{ fill: "rgba(255,255,255,0.03)" }}
              />
              <Bar dataKey="count" fill={COLORS.accent} radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Hotspots */}
        <div className="card">
          <div className="text-[13px] font-bold mb-3 flex items-center gap-2">
            <AlertTriangle size={14} className="text-danger" /> Hotspot Departments
          </div>
          {hotspots.length === 0 ? (
            <div className="text-text-faint text-sm text-center py-8">✅ No hotspots detected</div>
          ) : hotspots.map((h: any, i: number) => (
            <div key={i} className="flex items-center gap-3 p-3 rounded-lg bg-danger/5 border border-danger/20 mb-2">
              <span className="text-danger text-lg">🔴</span>
              <div>
                <span className="text-danger font-bold text-[13px]">{h._id?.department}</span>
                <span className="text-text-muted text-xs ml-1">— {h.count} open {h._id?.category} cases</span>
                <div className="text-[10px] text-text-faint">Recommend management review</div>
              </div>
            </div>
          ))}
        </div>

        {/* Recent cases */}
        <div className="card">
          <div className="text-[13px] font-bold mb-3">Recent Cases</div>
          <div className="space-y-2">
            {recentCases.map((c: any) => (
              <div key={c._id} className="flex items-center gap-3 py-2 border-b border-border last:border-0">
                <div className="flex-1 min-w-0">
                  <div className="text-[12px] font-semibold truncate">{c.title}</div>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="tracking-id">{c.trackingId}</span>
                    <span className="text-[10px] text-text-faint">{c.department}</span>
                  </div>
                </div>
                <span className={`badge ${statusBadgeClass(c.status)}`}>{c.status}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
