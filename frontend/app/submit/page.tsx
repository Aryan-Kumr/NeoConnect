"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import AppLayout from "@/components/layout/AppLayout";
import { casesApi, aiApi } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { Send, Upload, CheckCircle, Sparkles, AlertTriangle } from "lucide-react";
import toast from "react-hot-toast";

const CATEGORIES = ["Safety", "Policy", "Facilities", "HR", "Other"];
const DEPARTMENTS = ["Engineering", "Sales", "Operations", "Marketing", "Finance", "HR", "IT", "Legal", "Other"];
const SEVERITIES = ["Low", "Medium", "High"];

export default function SubmitPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [form, setForm] = useState({
    title: "", category: "Safety", department: user?.department || "Engineering",
    location: "", severity: "Medium", description: "", anonymous: false,
  });
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState<string | null>(null);

  // AI state
  const [aiEnabled, setAiEnabled] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiResult, setAiResult] = useState<any>(null);

  useEffect(() => {
    aiApi.status()
      .then((r) => setAiEnabled(!!r.data?.enabled))
      .catch(() => setAiEnabled(false));
  }, []);

  const set = (k: string, v: any) => setForm((f) => ({ ...f, [k]: v }));

  const runAiSuggest = async () => {
    if (!form.title.trim() || !form.description.trim()) {
      toast.error("Add a title and description first");
      return;
    }
    setAiLoading(true);
    setAiResult(null);
    try {
      const res = await aiApi.classify(form.title, form.description);
      const ai = res.data;
      setAiResult(ai);
      // Auto-apply AI suggestions to the form
      setForm((f) => ({
        ...f,
        category: ai.suggestedCategory || f.category,
        severity: ai.suggestedSeverity || f.severity,
        department: ai.suggestedDepartment || f.department,
      }));
      toast.success("AI suggestions applied — review before submitting");
    } catch (err: any) {
      toast.error(err.response?.data?.error || "AI suggestion failed");
    } finally {
      setAiLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title || !form.description || !form.location) {
      toast.error("Please fill all required fields");
      return;
    }

    setLoading(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, String(v)));
      if (file) fd.append("attachment", file);

      const res = await casesApi.submit(fd);
      setSubmitted(res.data.trackingId);
    } catch (err: any) {
      toast.error(err.response?.data?.error || "Failed to submit case");
    } finally {
      setLoading(false);
    }
  };

  if (submitted) return (
    <AppLayout>
      <div className="max-w-md mx-auto text-center py-16 animate-slide-up">
        <CheckCircle size={48} className="text-accent mx-auto mb-4" />
        <div className="text-[20px] font-bold mb-2">Submitted Successfully</div>
        <div className="text-text-muted mb-6">Your case has been logged with a unique tracking ID</div>
        <div className="tracking-id text-[18px] px-6 py-3 inline-block mb-6">{submitted}</div>
        <div className="text-[11px] text-text-faint mb-8">Save this ID to track your case progress</div>
        <div className="flex gap-3 justify-center">
          <button className="btn-ghost" onClick={() => { setSubmitted(null); setForm({ title: "", category: "Safety", department: user?.department || "Engineering", location: "", severity: "Medium", description: "", anonymous: false }); setFile(null); setAiResult(null); }}>
            Submit Another
          </button>
          <button className="btn-primary" onClick={() => router.push("/cases")}>
            View My Cases
          </button>
        </div>
      </div>
    </AppLayout>
  );

  return (
    <AppLayout>
      <div className="max-w-2xl mx-auto">
        <div className="card">
          <div className="text-[16px] font-bold mb-1">Submit Feedback or Complaint</div>
          <div className="text-text-muted text-[12px] mb-6">
            All submissions receive a unique tracking ID. Nothing gets lost.
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="label">Title *</label>
              <input className="input" placeholder="Brief description of the issue…" value={form.title} onChange={(e) => set("title", e.target.value)} required />
            </div>

            <div>
              <label className="label">Description *</label>
              <textarea className="textarea" placeholder="Please provide as much detail as possible…" value={form.description} onChange={(e) => set("description", e.target.value)} rows={5} required />
            </div>

            {/* AI suggest button */}
            {aiEnabled && (
              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  onClick={runAiSuggest}
                  disabled={aiLoading || !form.title || !form.description}
                  className="btn-ghost text-[12px] gap-2 self-start"
                >
                  <Sparkles size={13} />
                  {aiLoading ? "Analysing…" : "Get AI Suggestions"}
                </button>

                {aiResult && (
                  <div className="rounded-lg border border-accent/30 bg-accent/5 p-3 text-[12px] space-y-2">
                    <div className="font-semibold flex items-center gap-1.5">
                      <Sparkles size={12} className="text-accent" />
                      AI analysis
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <div className="text-[10px] uppercase tracking-widest text-text-faint">Category</div>
                        <div>{aiResult.suggestedCategory}</div>
                        {aiResult.categoryReason && <div className="text-[10px] text-text-muted mt-0.5">{aiResult.categoryReason}</div>}
                      </div>
                      <div>
                        <div className="text-[10px] uppercase tracking-widest text-text-faint">Severity</div>
                        <div>{aiResult.suggestedSeverity}</div>
                        {aiResult.severityReason && <div className="text-[10px] text-text-muted mt-0.5">{aiResult.severityReason}</div>}
                      </div>
                      <div className="col-span-2">
                        <div className="text-[10px] uppercase tracking-widest text-text-faint">Suggested Department</div>
                        <div>{aiResult.suggestedDepartment}</div>
                        {aiResult.departmentReason && <div className="text-[10px] text-text-muted mt-0.5">{aiResult.departmentReason}</div>}
                      </div>
                      {aiResult.summary && (
                        <div className="col-span-2">
                          <div className="text-[10px] uppercase tracking-widest text-text-faint">Summary</div>
                          <div className="italic">{aiResult.summary}</div>
                        </div>
                      )}
                    </div>
                    {aiResult.urgent && (
                      <div className="flex items-start gap-2 p-2 rounded bg-red-500/10 border border-red-500/30 text-red-300">
                        <AlertTriangle size={13} className="mt-0.5 flex-shrink-0" />
                        <div>
                          <div className="font-semibold">Flagged urgent</div>
                          <div className="text-[11px]">{aiResult.urgentReason}</div>
                        </div>
                      </div>
                    )}
                    <div className="text-[10px] text-text-faint">
                      Suggestions have been applied to the form. Review and edit before submitting.
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">Category *</label>
                <select className="select" value={form.category} onChange={(e) => set("category", e.target.value)}>
                  {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label className="label">Department *</label>
                <select className="select" value={form.department} onChange={(e) => set("department", e.target.value)}>
                  {DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">Location *</label>
                <input className="input" placeholder="Building, floor, site…" value={form.location} onChange={(e) => set("location", e.target.value)} required />
              </div>
              <div>
                <label className="label">Severity *</label>
                <select className="select" value={form.severity} onChange={(e) => set("severity", e.target.value)}>
                  {SEVERITIES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>

            {/* File upload */}
            <div>
              <label className="label">Attachment (optional)</label>
              <label className="flex flex-col items-center gap-2 border-2 border-dashed border-border-bright rounded-lg p-6 cursor-pointer hover:border-accent hover:bg-accent/5 transition-colors text-text-muted hover:text-accent">
                <Upload size={22} />
                <span className="text-[12px]">{file ? file.name : "Click to attach a photo or PDF"}</span>
                <span className="text-[10px] text-text-faint">JPG, PNG, WEBP, PDF — max 10 MB</span>
                <input type="file" className="hidden" accept=".jpg,.jpeg,.png,.webp,.pdf" onChange={(e) => setFile(e.target.files?.[0] || null)} />
              </label>
            </div>

            {/* Anonymous toggle */}
            <div className="flex items-center gap-3 p-4 rounded-lg bg-surface-alt border border-border">
              <button
                type="button"
                onClick={() => set("anonymous", !form.anonymous)}
                className={`relative w-10 h-5 rounded-full transition-colors flex-shrink-0 ${form.anonymous ? "bg-accent" : "bg-border-bright"}`}
              >
                <span className={`absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${form.anonymous ? "translate-x-5" : ""}`} />
              </button>
              <div>
                <div className="text-[13px] font-semibold">Submit Anonymously</div>
                <div className="text-[11px] text-text-muted">Your name will not be visible to case managers</div>
              </div>
            </div>

            <button type="submit" className="btn-primary w-full justify-center py-3 text-sm" disabled={loading}>
              <Send size={14} />
              {loading ? "Submitting…" : "Submit Case"}
            </button>
          </form>
        </div>
      </div>
    </AppLayout>
  );
}
