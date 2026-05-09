"use client";

import { useEffect, useState, useCallback } from "react";
import AppLayout from "@/components/layout/AppLayout";
import { casesApi, usersApi, aiApi } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { formatDate, statusBadgeClass, severityClass } from "@/lib/utils";
import { Search, X, ChevronRight, Sparkles, AlertTriangle, FileText, MessageSquareText } from "lucide-react";
import toast from "react-hot-toast";

const STATUSES = ["New", "Assigned", "In Progress", "Pending", "Escalated", "Resolved"];
const CATEGORIES = ["Safety", "Policy", "Facilities", "HR", "Other"];

function CasePanel({ c, onClose, onUpdated, isManager, aiEnabled }: any) {
  const [note, setNote] = useState("");
  const [status, setStatus] = useState(c.status);
  const [saving, setSaving] = useState(false);
  const [aiSummary, setAiSummary] = useState<string | null>(null);
  const [aiSummaryLoading, setAiSummaryLoading] = useState(false);
  const [aiDraftLoading, setAiDraftLoading] = useState(false);

  const saveUpdate = async () => {
    setSaving(true);
    try {
      if (status !== c.status) {
        await casesApi.updateStatus(c._id, status, note);
      } else if (note.trim()) {
        await casesApi.addNote(c._id, note);
      }
      toast.success("Case updated");
      setNote("");
      onUpdated();
    } catch {
      toast.error("Failed to update case");
    } finally {
      setSaving(false);
    }
  };

  const runSummarize = async () => {
    setAiSummaryLoading(true);
    try {
      const r = await aiApi.summarize(c._id);
      setAiSummary(r.data.summary);
    } catch (err: any) {
      toast.error(err.response?.data?.error || "AI summary failed");
    } finally {
      setAiSummaryLoading(false);
    }
  };

  const runSuggestResponse = async () => {
    setAiDraftLoading(true);
    try {
      const r = await aiApi.suggestResponse(c._id);
      setNote(r.data.draft);
      toast.success("Draft inserted — edit before saving");
    } catch (err: any) {
      toast.error(err.response?.data?.error || "AI draft failed");
    } finally {
      setAiDraftLoading(false);
    }
  };

  const ai = c.aiClassification;

  return (
    <div className="fixed inset-y-0 right-0 w-[440px] bg-surface border-l border-border-bright z-40 flex flex-col animate-slide-in-right overflow-y-auto">
      <div className="flex items-start justify-between p-6 border-b border-border">
        <div>
          <span className="tracking-id block mb-2">{c.trackingId}</span>
          <div className="text-[15px] font-bold">{c.title}</div>
        </div>
        <button onClick={onClose} className="text-text-muted hover:text-text-primary"><X size={18} /></button>
      </div>

      <div className="p-6 space-y-4 flex-1">
        {/* Badges */}
        <div className="flex flex-wrap gap-2">
          <span className={`badge ${statusBadgeClass(c.status)}`}>{c.status}</span>
          <span className={`badge ${c.severity === "High" ? "badge-escalated" : c.severity === "Medium" ? "badge-assigned" : "badge-resolved"}`}>{c.severity}</span>
          <span className="badge badge-new">{c.category}</span>
          {c.anonymous && <span className="badge badge-pending">Anonymous</span>}
          {ai?.urgent && (
            <span className="badge badge-escalated flex items-center gap-1">
              <AlertTriangle size={10} /> AI Urgent
            </span>
          )}
        </div>

        <p className="text-[13px] text-text-muted leading-relaxed">{c.description}</p>

        <div className="grid grid-cols-2 gap-3">
          {[["Department", c.department], ["Location", c.location], ["Submitted", formatDate(c.createdAt)], ["Assignee", c.assignedTo?.name || "Unassigned"]].map(([k, v]) => (
            <div key={k}>
              <div className="text-[9px] text-text-faint uppercase tracking-widest">{k}</div>
              <div className="text-[13px] mt-0.5">{v}</div>
            </div>
          ))}
        </div>

        {/* AI insights */}
        {ai && (ai.suggestedCategory || ai.summary) && (
          <div className="rounded-lg border border-accent/30 bg-accent/5 p-3 text-[12px] space-y-2">
            <div className="font-semibold flex items-center gap-1.5">
              <Sparkles size={12} className="text-accent" />
              AI Triage
            </div>
            {ai.summary && <div className="italic text-text-muted">{ai.summary}</div>}
            <div className="grid grid-cols-3 gap-2 text-[11px]">
              {ai.suggestedCategory && (
                <div>
                  <div className="text-[9px] uppercase tracking-widest text-text-faint">Suggested Category</div>
                  <div>{ai.suggestedCategory}</div>
                </div>
              )}
              {ai.suggestedSeverity && (
                <div>
                  <div className="text-[9px] uppercase tracking-widest text-text-faint">Suggested Severity</div>
                  <div>{ai.suggestedSeverity}</div>
                </div>
              )}
              {ai.suggestedDepartment && (
                <div>
                  <div className="text-[9px] uppercase tracking-widest text-text-faint">Suggested Routing</div>
                  <div>{ai.suggestedDepartment}</div>
                </div>
              )}
            </div>
            {ai.urgent && ai.urgentReason && (
              <div className="flex items-start gap-2 p-2 rounded bg-red-500/10 border border-red-500/30 text-red-300">
                <AlertTriangle size={12} className="mt-0.5 flex-shrink-0" />
                <div className="text-[11px]">{ai.urgentReason}</div>
              </div>
            )}
          </div>
        )}

        {/* AI summary on demand */}
        {isManager && aiEnabled && (
          <div className="space-y-2">
            <button
              type="button"
              onClick={runSummarize}
              disabled={aiSummaryLoading}
              className="btn-ghost text-[11px] gap-2"
            >
              <FileText size={12} />
              {aiSummaryLoading ? "Summarising…" : "AI Brief Summary"}
            </button>
            {aiSummary && (
              <div className="rounded-lg border border-border bg-surface-alt p-3 text-[12px] whitespace-pre-wrap leading-relaxed">
                {aiSummary}
              </div>
            )}
          </div>
        )}

        {/* Activity */}
        {c.activity?.length > 0 && (
          <div>
            <div className="text-[10px] font-bold text-text-faint uppercase tracking-widest mb-3">Activity</div>
            <div className="space-y-3">
              {c.activity.map((a: any, i: number) => (
                <div key={i} className="flex gap-3">
                  <div className={`w-2 h-2 rounded-full mt-1.5 flex-shrink-0 ${a.action.startsWith("ai_") ? "bg-purple-400" : "bg-accent"}`} />
                  <div>
                    <div className="text-[12px]">{a.message}</div>
                    <div className="text-[10px] text-text-faint">
                      {a.performedBy?.name || (a.action.startsWith("ai_") ? "AI Agent" : "System")} · {formatDate(a.performedAt)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Case manager actions */}
        {isManager && (
          <div className="space-y-3 pt-3 border-t border-border">
            <div>
              <label className="label">Update Status</label>
              <select className="select" value={status} onChange={(e) => setStatus(e.target.value)}>
                {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <div className="flex items-center justify-between">
                <label className="label">Add Note / Response</label>
                {aiEnabled && (
                  <button
                    type="button"
                    onClick={runSuggestResponse}
                    disabled={aiDraftLoading}
                    className="text-[10px] text-accent hover:underline flex items-center gap-1"
                  >
                    <MessageSquareText size={11} />
                    {aiDraftLoading ? "Drafting…" : "AI Draft"}
                  </button>
                )}
              </div>
              <textarea className="textarea text-[12px]" rows={4} placeholder="Add a note…" value={note} onChange={(e) => setNote(e.target.value)} />
            </div>
            <button className="btn-primary w-full justify-center" onClick={saveUpdate} disabled={saving || (!note.trim() && status === c.status)}>
              {saving ? "Saving…" : "Save Update"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function AssignModal({ c, managers, onAssign, onClose }: any) {
  const [selected, setSelected] = useState(managers[0]?._id || "");
  const [loading, setLoading] = useState(false);

  const doAssign = async () => {
    setLoading(true);
    try {
      await casesApi.assign(c._id, selected);
      toast.success("Case assigned!");
      onAssign();
    } catch {
      toast.error("Failed to assign case");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="card w-full max-w-md animate-slide-up" onClick={(e) => e.stopPropagation()}>
        <div className="text-[16px] font-bold mb-1">Assign Case Manager</div>
        <div className="flex items-center gap-2 mb-5">
          <span className="tracking-id">{c.trackingId}</span>
          <span className="text-text-muted text-[12px] truncate">{c.title}</span>
        </div>

        {/* Show AI routing hint if available */}
        {c.aiClassification?.suggestedDepartment && (
          <div className="rounded-lg border border-accent/30 bg-accent/5 p-3 mb-4 text-[11px] flex items-start gap-2">
            <Sparkles size={12} className="text-accent mt-0.5 flex-shrink-0" />
            <div>
              AI suggested routing to <span className="font-semibold">{c.aiClassification.suggestedDepartment}</span>.
              {c.aiClassification.departmentReason && <div className="text-text-muted mt-1">{c.aiClassification.departmentReason}</div>}
            </div>
          </div>
        )}

        <label className="label">Select Case Manager</label>
        <select className="select mb-4" value={selected} onChange={(e) => setSelected(e.target.value)}>
          {managers.map((m: any) => (
            <option key={m._id} value={m._id}>{m.name} — {m.department}</option>
          ))}
        </select>

        <p className="text-[11px] text-text-muted mb-5">
          The case manager will be notified and must respond within 7 working days.
        </p>

        <div className="flex gap-2 justify-end">
          <button className="btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn-primary" onClick={doAssign} disabled={loading || !selected}>
            {loading ? "Assigning…" : "Assign"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function CasesPage() {
  const { user, isRole } = useAuth();
  const [cases, setCases] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [filterCat, setFilterCat] = useState("");
  const [activeCase, setActiveCase] = useState<any>(null);
  const [assignTarget, setAssignTarget] = useState<any>(null);
  const [managers, setManagers] = useState<any[]>([]);
  const [aiEnabled, setAiEnabled] = useState(false);

  const fetchCases = useCallback(async () => {
    setLoading(true);
    try {
      const res = await casesApi.list({ search, status: filterStatus, category: filterCat });
      setCases(res.data.cases);
    } catch {
      toast.error("Failed to load cases");
    } finally {
      setLoading(false);
    }
  }, [search, filterStatus, filterCat]);

  useEffect(() => { fetchCases(); }, [fetchCases]);

  useEffect(() => {
    if (isRole("secretariat", "admin")) {
      usersApi.getCaseManagers().then((r) => setManagers(r.data));
    }
    aiApi.status()
      .then((r) => setAiEnabled(!!r.data?.enabled))
      .catch(() => setAiEnabled(false));
  }, []);

  const isManager = isRole("casemanager", "secretariat", "admin");

  return (
    <AppLayout>
      {/* Filters */}
      <div className="flex flex-wrap gap-3 mb-5">
        <div className="relative">
          <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-faint" />
          <input
            className="input pl-8 w-56 text-[12px]"
            placeholder="Search cases…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select className="select w-36 text-[12px]" value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
          <option value="">All Statuses</option>
          {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select className="select w-32 text-[12px]" value={filterCat} onChange={(e) => setFilterCat(e.target.value)}>
          <option value="">All Categories</option>
          {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <span className="ml-auto text-text-faint text-[12px] self-center">{cases.length} case(s)</span>
      </div>

      {/* Table */}
      <div className="card p-0 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="neo-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Title</th>
                <th>Category</th>
                <th>Department</th>
                <th>Severity</th>
                <th>Status</th>
                <th>Assignee</th>
                <th>Submitted</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={9} className="text-center text-text-faint py-12">Loading…</td></tr>
              ) : cases.length === 0 ? (
                <tr><td colSpan={9} className="text-center text-text-faint py-12">No cases found</td></tr>
              ) : cases.map((c: any) => (
                <tr key={c._id} className="cursor-pointer" onClick={() => setActiveCase(c)}>
                  <td>
                    <span className="tracking-id">{c.trackingId}</span>
                    {c.aiClassification?.urgent && (
                      <div className="text-[9px] text-red-400 flex items-center gap-1 mt-1">
                        <AlertTriangle size={9} /> AI Urgent
                      </div>
                    )}
                  </td>
                  <td>
                    <div className="font-semibold text-[13px] max-w-[180px] truncate">{c.title}</div>
                    {c.anonymous && <div className="text-[9px] text-text-faint">Anonymous</div>}
                  </td>
                  <td className="text-text-muted">{c.category}</td>
                  <td className="text-text-muted">{c.department}</td>
                  <td><span className={severityClass(c.severity)}>{c.severity}</span></td>
                  <td><span className={`badge ${statusBadgeClass(c.status)}`}>{c.status}</span></td>
                  <td className="text-text-muted text-[12px]">{c.assignedTo?.name || <span className="text-text-faint">—</span>}</td>
                  <td className="text-text-muted text-[12px]">{formatDate(c.createdAt)}</td>
                  <td onClick={(e) => e.stopPropagation()}>
                    <div className="flex gap-1.5">
                      <button className="btn-ghost btn-sm" onClick={() => setActiveCase(c)}>
                        <ChevronRight size={12} />
                      </button>
                      {isRole("secretariat", "admin") && !c.assignedTo && (
                        <button
                          className="btn-primary btn-sm"
                          onClick={() => setAssignTarget(c)}
                        >
                          Assign
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Case detail panel */}
      {activeCase && (
        <>
          <div className="fixed inset-0 z-30" onClick={() => setActiveCase(null)} />
          <CasePanel
            c={activeCase}
            onClose={() => setActiveCase(null)}
            onUpdated={() => { fetchCases(); setActiveCase(null); }}
            isManager={isManager}
            aiEnabled={aiEnabled}
          />
        </>
      )}

      {/* Assign modal */}
      {assignTarget && (
        <AssignModal
          c={assignTarget}
          managers={managers}
          onAssign={() => { fetchCases(); setAssignTarget(null); }}
          onClose={() => setAssignTarget(null)}
        />
      )}
    </AppLayout>
  );
}
