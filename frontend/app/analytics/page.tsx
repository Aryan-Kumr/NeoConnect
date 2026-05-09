"use client";

import { useEffect, useState } from "react";
import AppLayout from "@/components/layout/AppLayout";
import { analyticsApi } from "@/lib/api";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, PieChart, Pie, Legend } from "recharts";
import { AlertTriangle } from "lucide-react";
import { formatDate } from "@/lib/utils";
import toast from "react-hot-toast";

const CATEGORIES = ["Safety", "Policy", "Facilities", "HR", "Other"];
const DEPTS = ["Engineering", "Sales", "Operations", "Marketing", "Finance", "IT", "HR"];

const heatColor = (val: number, max: number) => {
  if (val === 0) return { bg: "#181c26", text: "#4a5168" };
  const pct = val / max;
  if (pct < 0.3) return { bg: "rgba(0,229,160,0.15)", text: "#00e5a0" };
  if (pct < 0.6) return { bg: "rgba(255,179,71,0.2)", text: "#ffb347" };
  return { bg: "rgba(255,77,109,0.25)", text: "#ff4d6d" };
};

export default function AnalyticsPage() {
  const [overview, setOverview] = useState<any>(null);
  const [heatmap, setHeatmap] = useState<any[]>([]);
  const [hotspots, setHotspots] = useState<any[]>([]);
  const [atRisk, setAtRisk] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      analyticsApi.overview(),
      analyticsApi.heatmap(),
      analyticsApi.hotspots(),
      analyticsApi.escalationRisk(),
    ])
      .then(([ov, hm, hs, ar]) => {
        setOverview(ov.data);
        setHeatmap(hm.data);
        setHotspots(hs.data);
        setAtRisk(ar.data);
      })
      .catch(() => toast.error("Failed to load analytics"))
      .finally(() => setLoading(false));
  }, []);

  const getHeat = (dept: string, cat: string) => {
    const entry = heatmap.find((h) => h._id?.department === dept && h._id?.category === cat);
    return entry?.count || 0;
  };
  const maxHeat = Math.max(...heatmap.map((h) => h.count), 1);

  const statusData = overview?.byStatus?.map((s: any) => ({ name: s._id, value: s.count })) || [];
  const catData = overview?.byCategory?.map((c: any) => ({ name: c._id, count: c.count })) || [];
  const deptData = overview?.byDepartment?.slice(0, 8).map((d: any) => ({ name: d._id, count: d.count })) || [];

  const PIE_COLORS = ["#4d9fff", "#ffb347", "#00e5a0", "#8891a8", "#ff4d6d", "#a855f7"];

  if (loading) return <AppLayout><div className="text-text-faint animate-pulse">Loading analytics…</div></AppLayout>;

  return (
    <AppLayout>
      {/* Overview cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {[
          { label: "Total Cases", value: overview?.total || 0 },
          { label: "Escalated", value: overview?.escalated || 0 },
          { label: "Resolved", value: overview?.resolved || 0 },
          { label: "Avg Resolution", value: `${overview?.avgResolutionDays || 0}d` },
        ].map(({ label, value }) => (
          <div key={label} className="card text-center">
            <div className="font-mono text-2xl font-bold text-accent mb-1">{value}</div>
            <div className="text-[10px] text-text-muted uppercase tracking-widest">{label}</div>
          </div>
        ))}
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-6">
        <div className="card lg:col-span-2">
          <div className="text-[13px] font-bold mb-4">Cases by Department</div>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={deptData} layout="vertical">
              <XAxis type="number" tick={{ fill: "#4a5168", fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis type="category" dataKey="name" tick={{ fill: "#8891a8", fontSize: 11 }} axisLine={false} tickLine={false} width={90} />
              <Tooltip contentStyle={{ background: "#11141c", border: "1px solid #1e2433", borderRadius: 6, fontSize: 12, color: "#e8eaf0" }} cursor={{ fill: "rgba(255,255,255,0.03)" }} />
              <Bar dataKey="count" radius={[0, 4, 4, 0]}>
                {deptData.map((_: any, i: number) => <Cell key={i} fill={i < 2 ? "#ff4d6d" : i < 4 ? "#ffb347" : "#00e5a0"} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="card">
          <div className="text-[13px] font-bold mb-4">Status Distribution</div>
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie data={statusData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={70} paddingAngle={2}>
                {statusData.map((_: any, i: number) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
              </Pie>
              <Tooltip contentStyle={{ background: "#11141c", border: "1px solid #1e2433", borderRadius: 6, fontSize: 12, color: "#e8eaf0" }} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Heatmap */}
      <div className="card mb-6 overflow-x-auto">
        <div className="text-[13px] font-bold mb-4">Department × Category Heatmap</div>
        <div className="min-w-[500px]">
          {/* Header */}
          <div className="grid gap-1 mb-1" style={{ gridTemplateColumns: `100px repeat(${CATEGORIES.length}, 1fr)` }}>
            <div />
            {CATEGORIES.map((c) => (
              <div key={c} className="text-[9px] text-text-faint uppercase tracking-widest text-center">{c}</div>
            ))}
          </div>
          {/* Rows */}
          {DEPTS.map((dept) => (
            <div key={dept} className="grid gap-1 mb-1" style={{ gridTemplateColumns: `100px repeat(${CATEGORIES.length}, 1fr)` }}>
              <div className="text-[11px] text-text-muted flex items-center">{dept}</div>
              {CATEGORIES.map((cat) => {
                const val = getHeat(dept, cat);
                const { bg, text } = heatColor(val, maxHeat);
                return (
                  <div
                    key={cat}
                    className="h-9 rounded flex items-center justify-center font-mono text-[11px] font-bold transition-transform hover:scale-105 cursor-default"
                    style={{ background: bg, color: text }}
                    title={`${dept} / ${cat}: ${val} cases`}
                  >
                    {val || ""}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {/* Two bottom cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Hotspots */}
        <div className="card">
          <div className="text-[13px] font-bold mb-3 flex items-center gap-2">
            <AlertTriangle size={14} className="text-danger" /> Hotspot Alerts
          </div>
          {hotspots.length === 0 ? (
            <div className="text-text-faint text-sm py-4">✅ No hotspots detected</div>
          ) : hotspots.map((h: any, i: number) => (
            <div key={i} className="p-3 rounded-lg bg-danger/5 border border-danger/20 mb-2">
              <span className="text-danger font-bold text-[13px]">{h._id?.department}</span>
              <span className="text-text-muted text-[12px] ml-1">— {h.count} open {h._id?.category} cases</span>
              <div className="text-[10px] text-text-faint mt-1">Recommend proactive management review</div>
            </div>
          ))}
        </div>

        {/* Escalation risk */}
        <div className="card">
          <div className="text-[13px] font-bold mb-3">Escalation Risk</div>
          {atRisk.length === 0 ? (
            <div className="text-text-faint text-sm py-4">No cases approaching SLA limit</div>
          ) : atRisk.map((c: any) => (
            <div key={c._id} className="flex items-center gap-3 py-2.5 border-b border-border last:border-0">
              <div className="flex-1 min-w-0">
                <div className="text-[12px] font-semibold truncate">{c.title}</div>
                <div className="text-[10px] text-text-faint">{c.department} · {c.assignedTo?.name || "Unassigned"}</div>
              </div>
              <div className="text-right flex-shrink-0">
                <div className={`font-mono text-[13px] font-bold ${c.daysOpen >= 7 ? "text-danger" : "text-warn"}`}>
                  {c.daysOpen}d
                </div>
                <div className="text-[9px] text-text-faint">{c.daysOpen >= 7 ? "⚠ Escalate" : "Monitor"}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </AppLayout>
  );
}
