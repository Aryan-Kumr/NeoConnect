"use client";

import { useEffect, useState } from "react";
import AppLayout from "@/components/layout/AppLayout";
import { pollsApi } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { Plus, X } from "lucide-react";
import { formatDate } from "@/lib/utils";
import toast from "react-hot-toast";

export default function PollsPage() {
  const { isRole } = useAuth();
  const [polls, setPolls] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [newQ, setNewQ] = useState("");
  const [newOpts, setNewOpts] = useState(["", ""]);
  const [saving, setSaving] = useState(false);

  const fetchPolls = async () => {
    try {
      const res = await pollsApi.list();
      setPolls(res.data);
    } catch {
      toast.error("Failed to load polls");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchPolls(); }, []);

  const vote = async (pollId: string, idx: number) => {
    try {
      await pollsApi.vote(pollId, idx);
      toast.success("Vote cast!");
      fetchPolls();
    } catch (err: any) {
      toast.error(err.response?.data?.error || "Failed to vote");
    }
  };

  const createPoll = async () => {
    const opts = newOpts.filter((o) => o.trim());
    if (!newQ.trim() || opts.length < 2) {
      toast.error("Question and at least 2 options required");
      return;
    }
    setSaving(true);
    try {
      await pollsApi.create({ question: newQ, options: opts.map((o) => ({ text: o })) });
      toast.success("Poll created!");
      setNewQ(""); setNewOpts(["", ""]); setCreating(false);
      fetchPolls();
    } catch {
      toast.error("Failed to create poll");
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppLayout>
      {isRole("secretariat", "admin") && (
        <div className="mb-5">
          {creating ? (
            <div className="card max-w-xl">
              <div className="text-[15px] font-bold mb-4">Create New Poll</div>
              <div className="space-y-3">
                <div>
                  <label className="label">Question</label>
                  <input className="input" placeholder="What would you like to ask staff?" value={newQ} onChange={(e) => setNewQ(e.target.value)} />
                </div>
                {newOpts.map((o, i) => (
                  <div key={i}>
                    <label className="label">Option {i + 1}</label>
                    <div className="flex gap-2">
                      <input className="input" placeholder={`Option ${i + 1}…`} value={o} onChange={(e) => setNewOpts((os) => os.map((x, j) => j === i ? e.target.value : x))} />
                      {newOpts.length > 2 && (
                        <button className="btn-ghost btn-sm" onClick={() => setNewOpts((os) => os.filter((_, j) => j !== i))}>
                          <X size={12} />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
                <button className="btn-ghost btn-sm" onClick={() => setNewOpts((o) => [...o, ""])}>
                  <Plus size={12} /> Add Option
                </button>
              </div>
              <div className="flex gap-2 mt-5 justify-end">
                <button className="btn-ghost" onClick={() => setCreating(false)}>Cancel</button>
                <button className="btn-primary" onClick={createPoll} disabled={saving}>
                  {saving ? "Creating…" : "Create Poll"}
                </button>
              </div>
            </div>
          ) : (
            <button className="btn-primary" onClick={() => setCreating(true)}>
              <Plus size={14} /> Create Poll
            </button>
          )}
        </div>
      )}

      {loading ? (
        <div className="text-text-faint animate-pulse">Loading polls…</div>
      ) : polls.length === 0 ? (
        <div className="card text-center py-16 text-text-faint">No polls yet</div>
      ) : (
        <div className="space-y-4 max-w-2xl">
          {polls.map((poll: any) => {
            const voted = poll.userVotedOption !== -1;
            return (
              <div key={poll._id} className="card">
                <div className="text-[15px] font-bold mb-1">{poll.question}</div>
                <div className="text-[11px] text-text-faint mb-4">
                  {formatDate(poll.createdAt)} · {poll.totalVotes} vote(s)
                  {!poll.isActive && <span className="ml-2 text-text-faint">[Closed]</span>}
                  {voted && <span className="ml-2 text-accent">✓ You voted</span>}
                </div>

                <div className="space-y-2">
                  {poll.options.map((opt: any, i: number) => {
                    const pct = poll.totalVotes > 0 ? Math.round((opt.voteCount / poll.totalVotes) * 100) : 0;
                    const isMyVote = poll.userVotedOption === i;
                    return (
                      <div
                        key={opt._id}
                        className={`relative rounded-lg border transition-all duration-150 overflow-hidden ${voted ? "cursor-default border-border" : "cursor-pointer border-border-bright hover:border-accent"} ${isMyVote ? "border-accent/40" : ""}`}
                        onClick={() => !voted && poll.isActive && vote(poll._id, i)}
                      >
                        {/* Progress bar */}
                        {voted && (
                          <div
                            className={`absolute inset-y-0 left-0 transition-all duration-500 ${isMyVote ? "bg-accent/20" : "bg-accent/5"}`}
                            style={{ width: `${pct}%` }}
                          />
                        )}
                        <div className="relative flex items-center justify-between px-4 py-3">
                          <span className="text-[13px] font-medium">
                            {isMyVote && <span className="text-accent mr-1.5">✓</span>}
                            {opt.text}
                          </span>
                          {voted && (
                            <span className="font-mono text-[12px] text-accent">{pct}%</span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {isRole("secretariat", "admin") && poll.isActive && (
                  <button className="btn-ghost btn-sm mt-4" onClick={async () => { await pollsApi.close(poll._id); fetchPolls(); }}>
                    Close Poll
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </AppLayout>
  );
}
