"use client";

import { Sparkles, ShieldCheck, Clock3, GitBranch } from "lucide-react";
import { LoginForm } from "@/features/auth/LoginForm";

/**
 * Login page.
 *
 * Refinements vs the previous version:
 *   - Dropped the radial-gradient bg → replaced with a quiet dotted grid
 *     (the "Linear/Stripe" canvas).
 *   - Layout is intentionally asymmetric: brand pinned to the top, hero
 *     stack sits at ~38% vertically (not centred). Form column is offset
 *     slightly upward (mt-[-4rem] on the inner block) so the visual
 *     centre of the page is not the geometric centre.
 *   - Hero copy: stronger weight, tighter tracking, positive contrast.
 *   - Feature list: numerical index in the corner of each row instead
 *     of a coloured icon tile — feels editorial, not "marketing card".
 *   - Footer is small mono text, bottom-left only (not centred).
 */

const FEATURES = [
  {
    icon: Sparkles,
    title: "Agentic AI triage",
    desc: "Every complaint is auto-classified, summarised, and routed by an OpenAI agent.",
  },
  {
    icon: ShieldCheck,
    title: "Anonymous by default",
    desc: "Identity is never visible to case managers unless the submitter opts in.",
  },
  {
    icon: Clock3,
    title: "7-day SLA escalation",
    desc: "Cases without a response in seven working days are flagged automatically.",
  },
  {
    icon: GitBranch,
    title: "Full audit trail",
    desc: "Every status change, note, and AI decision is logged against a tracking ID.",
  },
];

export default function LoginPage() {
  return (
    <div className="min-h-screen w-full bg-bg flex flex-col lg:flex-row">
      {/* ─── Left column — marketing/context ──────────────────────────────
          Hidden below lg. Asymmetric vertical rhythm: brand pinned top,
          hero pulled up from centre, footer stays bottom. */}
      <aside className="hidden lg:flex lg:w-[55%] xl:w-[58%] flex-col px-12 xl:px-20 py-10 relative overflow-hidden border-r border-border bg-dotted">
        {/* subtle radial vignette at top-left for depth, not glow */}
        <div
          aria-hidden
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              "radial-gradient(ellipse 60% 50% at 0% 0%, rgba(91,108,255,0.06), transparent 60%)",
          }}
        />

        {/* Brand */}
        <div className="relative">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-md bg-accent grid place-items-center text-white font-mono font-bold text-[12px] shadow-[inset_0_1px_0_0_rgba(255,255,255,0.15),0_1px_2px_0_rgba(0,0,0,0.4)]">
              N
            </div>
            <span className="text-[15px] font-semibold tracking-tight">
              NeoConnect
            </span>
          </div>
        </div>

        {/* Hero — pulled up from centre. */}
        <div className="relative mt-[16vh] max-w-[520px]">
          <div className="inline-flex items-center gap-2 mb-5 px-2.5 py-1 rounded-full border border-border-bright bg-surface/60 backdrop-blur-sm">
            <span className="w-1.5 h-1.5 rounded-full bg-accent" />
            <span className="text-[11px] text-text-secondary">
              Built for transparent feedback
            </span>
          </div>

          <h1 className="text-[40px] xl:text-[44px] leading-[1.05] font-semibold tracking-crisp text-text-primary">
            Every complaint
            <br />
            <span className="text-text-secondary">tracked, triaged,</span>
            <br />
            resolved.
          </h1>
          <p className="mt-5 text-[14px] text-text-muted max-w-md leading-relaxed">
            A staff feedback platform with built-in AI triage and a 7-day
            response SLA. Designed for trust between teams.
          </p>
        </div>

        {/* Feature list — editorial style with leading numerals. */}
        <div className="relative mt-auto pt-12">
          <ul className="space-y-5 max-w-[480px]">
            {FEATURES.map(({ icon: Icon, title, desc }, i) => (
              <li key={title} className="flex gap-4">
                <div className="flex-shrink-0 mt-0.5">
                  <span className="inline-flex items-center justify-center w-6 h-6 text-[10.5px] font-mono text-text-faint border border-border-bright rounded">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <Icon size={13} className="text-text-muted" />
                    <span className="text-[13.5px] font-medium text-text-primary">
                      {title}
                    </span>
                  </div>
                  <p className="text-[12.5px] text-text-muted leading-relaxed mt-0.5">
                    {desc}
                  </p>
                </div>
              </li>
            ))}
          </ul>

          <div className="mt-10 text-[10.5px] font-mono text-text-faint">
            © {new Date().getFullYear()} · NeoConnect Platform
          </div>
        </div>
      </aside>

      {/* ─── Right column — login form ────────────────────────────────────
          Form column intentionally NOT vertically centred — pulled up so
          the visual centre of the page sits above the geometric one. */}
      <main className="flex-1 flex flex-col px-6 sm:px-10 py-10 lg:py-14 relative">
        {/* Mobile-only brand */}
        <div className="lg:hidden flex items-center gap-2.5 mb-12">
          <div className="w-7 h-7 rounded-md bg-accent grid place-items-center text-white font-mono font-bold text-[12px] shadow-[inset_0_1px_0_0_rgba(255,255,255,0.15),0_1px_2px_0_rgba(0,0,0,0.4)]">
            N
          </div>
          <span className="text-[15px] font-semibold tracking-tight">
            NeoConnect
          </span>
        </div>

        <div className="flex-1 flex items-start lg:items-center justify-center">
          <div className="w-full max-w-[400px] lg:-mt-12 animate-slide-up">
            <LoginForm />

            <p className="mt-6 text-center text-[12px] text-text-muted">
              Trouble signing in?{" "}
              <a
                href="mailto:it@neoconnect.com"
                className="text-text-secondary hover:text-text-primary underline underline-offset-2 decoration-text-faint hover:decoration-text-secondary transition-colors"
              >
                Contact IT
              </a>
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
