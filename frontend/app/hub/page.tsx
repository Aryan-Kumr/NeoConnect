"use client";

import { useEffect, useState } from "react";
import AppLayout from "@/components/layout/AppLayout";
import { hubApi } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { Search, Plus, FileText, Download } from "lucide-react";
import { formatDate } from "@/lib/utils";
import toast from "react-hot-toast";

type Tab = "digest" | "impact" | "minutes";

export default function HubPage() {
  const { isRole } = useAuth();
  const [tab, setTab] = useState<Tab>("digest");
  const [digest, setDigest] = useState<any[]>([]);
  const [impact, setImpact] = useState<any[]>([]);
  const [minutes, setMinutes] = useState<any[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [creatingDigest, setCreatingDigest] = useState(false);
  const [newDigest, setNewDigest] = useState({ title: "", quarter: "", summary: "", outcome: "" });

  const loadData = async () => {
    setLoading(true);
    try {
      const [d, i, m] = await Promise.all([hubApi.getDigest(), hubApi.getImpact(), hubApi.getMinutes(search)]);
      setDigest(d.data);
      setImpact(i.data);
      setMinutes(m.data);
    } catch {
      toast.error("Failed to load hub data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, [search]);

  const saveDigest = async () => {
    try {
      await hubApi.createDigest(newDigest);
      toast.success("Digest post published!");
      setCreatingDigest(false);
      setNewDigest({ title: "", quarter: "", summary: "", outcome: "" });
      loadData();
    } catch {
      toast.error("Failed to publish digest");
    }
  };

  const TabBtn = ({ id, label }: { id: Tab; label: string }) => (
    <button
      className={tab === id ? "btn-primary btn-sm" : "btn-ghost btn-sm"}
      onClick={() => setTab(id)}
    >
      {label}
    </button>
  );

  return (
    <AppLayout>
      <div className="flex gap-2 mb-6">
        <TabBtn id="digest" label="Quarterly Digest" />
        <TabBtn id="impact" label="Impact Tracking" />
        <TabBtn id="minutes" label="Minutes Archive" />
      </div>

      {/* Digest tab */}
      {tab === "digest" && (
        <div className="max-w-2xl">
          {isRole("secretariat", "admin") && (
            <div className="mb-5">
              {creatingDigest ? (
                <div className="card">
                  <div className="text-[15px] font-bold mb-4">New Digest Post</div>
                  <div className="space-y-3">
                    {[["Title", "title", "E.g. Fire Safety Overhaul — Warehouse A"], ["Quarter", "quarter", "E.g. Q1 2025"], ["Summary", "summary", "What was raised and what happened…"], ["Outcome", "outcome", "What changed as a result…"]].map(([label, key, placeholder]) => (
                      <div key={key}>
                        <label className="label">{label}</label>
                        {key === "summary" || key === "outcome" ? (
                          <textarea className="textarea text-[12px]" placeholder={placeholder} rows={3} value={(newDigest as any)[key]} onChange={(e) => setNewDigest((d) => ({ ...d, [key]: e.target.value }))} />
                        ) : (
                          <input className="input" placeholder={placeholder} value={(newDigest as any)[key]} onChange={(e) => setNewDigest((d) => ({ ...d, [key]: e.target.value }))} />
                        )}
                      </div>
                    ))}
                  </div>
                  <div className="flex gap-2 mt-4 justify-end">
                    <button className="btn-ghost" onClick={() => setCreatingDigest(false)}>Cancel</button>
                    <button className="btn-primary" onClick={saveDigest}>Publish</button>
                  </div>
                </div>
              ) : (
                <button className="btn-primary" onClick={() => setCreatingDigest(true)}>
                  <Plus size={14} /> New Digest Post
                </button>
              )}
            </div>
          )}

          {loading ? <div className="text-text-faint animate-pulse">Loading…</div> : (
            <div className="space-y-4">
              {digest.map((d: any) => (
                <div key={d._id} className="card hover:border-border-bright transition-colors">
                  <div className="text-[10px] font-bold text-accent uppercase tracking-widest mb-2">
                    {d.quarter}
                  </div>
                  <div className="text-[16px] font-bold mb-2">{d.title}</div>
                  <p className="text-[13px] text-text-muted leading-relaxed mb-3">{d.summary}</p>
                  <div className="text-[12px] text-text-faint">
                    <span className="text-accent mr-1">📌</span> {d.outcome}
                  </div>
                  <div className="text-[10px] text-text-faint mt-2">
                    Published by {d.publishedBy?.name} · {formatDate(d.publishedAt)}
                  </div>
                </div>
              ))}
              {digest.length === 0 && <div className="card text-center py-12 text-text-faint">No digest posts yet</div>}
            </div>
          )}
        </div>
      )}

      {/* Impact tab */}
      {tab === "impact" && (
        <div className="card p-0 overflow-hidden max-w-4xl">
          <div className="grid grid-cols-3 bg-surface-alt border-b border-border">
            {["What Was Raised", "Action Taken", "What Changed"].map((h) => (
              <div key={h} className="px-4 py-3 text-[10px] font-bold text-text-faint uppercase tracking-[1.5px]">{h}</div>
            ))}
          </div>
          {impact.map((row: any, i: number) => (
            <div key={i} className="grid grid-cols-3 border-b border-border last:border-0 hover:bg-surface-alt/50 transition-colors">
              <div className="px-4 py-4 text-[13px] text-text-muted">{row.raised}</div>
              <div className="px-4 py-4 text-[13px]">{row.action}</div>
              <div className="px-4 py-4 text-[13px] text-accent">{row.changed}</div>
            </div>
          ))}
        </div>
      )}

      {/* Minutes tab */}
      {tab === "minutes" && (
        <div className="max-w-2xl">
          <div className="flex gap-3 mb-5">
            <div className="relative flex-1">
              <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-faint" />
              <input className="input pl-8 text-[12px]" placeholder="Search meeting minutes…" value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
            {isRole("secretariat", "admin") && (
              <button className="btn-ghost btn-sm">
                <Plus size={13} /> Upload
              </button>
            )}
          </div>

          {loading ? <div className="text-text-faint animate-pulse">Loading…</div> : (
            <div className="space-y-3">
              {minutes.map((m: any) => (
                <div key={m._id} className="card flex items-center gap-4 py-3.5">
                  <FileText size={28} className="text-text-faint flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <div className="text-[13px] font-semibold truncate">{m.title}</div>
                    <div className="text-[11px] text-text-faint mt-0.5">
                      {formatDate(m.date)} · {m.uploadedBy?.name}
                      {m.file?.size && ` · ${(m.file.size / 1024).toFixed(0)} KB`}
                    </div>
                  </div>
                  {m.file && (
                    <a href={`/uploads/${m.file.filename}`} download className="btn-ghost btn-sm">
                      <Download size={13} />
                    </a>
                  )}
                </div>
              ))}
              {minutes.length === 0 && (
                <div className="card text-center py-12 text-text-faint">No minutes uploaded yet</div>
              )}
            </div>
          )}
        </div>
      )}
    </AppLayout>
  );
}
