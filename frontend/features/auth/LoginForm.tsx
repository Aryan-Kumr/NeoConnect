"use client";

import { useState } from "react";
import { Mail, Lock, Eye, EyeOff, AlertCircle, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Card } from "@/components/ui/Card";
import { useLogin } from "./useLogin";

const DEMO_ACCOUNTS = [
  { label: "Admin",        email: "admin@neoconnect.com" },
  { label: "Secretariat",  email: "secretariat@neoconnect.com" },
  { label: "Case Manager", email: "sarah@neoconnect.com" },
  { label: "Staff",        email: "staff@neoconnect.com" },
];

/**
 * LoginForm.
 *
 * Refinements:
 * - Card uses `elevated` so it sits visibly ABOVE the page (drop shadow,
 *   slightly lighter bg) — gives the form physical presence.
 * - Title: 22px / semibold / tight tracking.
 * - Description: 13px muted, sits closer to the title.
 * - Inputs use Lock/Mail icons in a quieter faint color (not accent).
 * - The "show password" toggle is a small ghost button — no border, no glow.
 * - Demo accounts are now a single-row grid of muted chips, not the
 *   bordered tile cluster (which had four perfectly equal boxes — the
 *   most "AI generated SaaS" look you can have).
 */
export function LoginForm() {
  const {
    email,
    password,
    setEmail,
    setPassword,
    errors,
    submitting,
    submit,
    setDemoCredentials,
  } = useLogin();

  const [showPassword, setShowPassword] = useState(false);

  return (
    <Card variant="elevated" padding="lg">
      <Card.Header>
        <Card.Title>Sign in</Card.Title>
        <Card.Description>
          Use your work credentials. New accounts are provisioned by IT.
        </Card.Description>
      </Card.Header>

      {errors.form && (
        <div
          role="alert"
          className="mb-5 flex items-start gap-2 rounded-lg border border-danger/30 bg-danger/[0.06] px-3 py-2.5 text-[12.5px] text-danger animate-fade-in"
        >
          <AlertCircle size={14} className="mt-px flex-shrink-0" />
          <span className="leading-snug">{errors.form}</span>
        </div>
      )}

      <form onSubmit={submit} className="space-y-4" noValidate>
        <Input
          label="Work email"
          type="email"
          autoComplete="email"
          autoFocus
          placeholder="you@company.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={errors.email}
          leftIcon={<Mail size={14} />}
          disabled={submitting}
        />

        <Input
          label="Password"
          type={showPassword ? "text" : "password"}
          autoComplete="current-password"
          placeholder="Enter password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={errors.password}
          leftIcon={<Lock size={14} />}
          disabled={submitting}
          rightSlot={
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="h-7 w-7 inline-flex items-center justify-center rounded-md text-text-faint hover:text-text-primary hover:bg-surface-alt transition-colors"
              tabIndex={-1}
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
            </button>
          }
        />

        <Button
          type="submit"
          variant="primary"
          size="lg"
          fullWidth
          loading={submitting}
          rightIcon={!submitting ? <ArrowRight size={15} /> : undefined}
          className="mt-1"
        >
          {submitting ? "Signing in" : "Sign in"}
        </Button>
      </form>

      {/* Demo accounts — restrained chip row instead of the 4-box grid.
          Visible asymmetry: the chips wrap naturally with small horizontal
          gap; no enforced width-equality between them. */}
      <Card.Footer>
        <div className="flex items-center justify-between mb-2.5">
          <div className="text-[11px] font-medium text-text-muted">
            Demo accounts
          </div>
          <div className="text-[10.5px] font-mono text-text-faint">
            Password123!
          </div>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {DEMO_ACCOUNTS.map((d) => (
            <button
              key={d.email}
              type="button"
              onClick={() => setDemoCredentials(d.email)}
              disabled={submitting}
              className="
                inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md
                bg-surface-alt border border-border-bright
                text-[11.5px] text-text-secondary
                transition-colors duration-150
                hover:bg-surface-elevated hover:text-text-primary hover:border-text-faint
                disabled:opacity-50
              "
            >
              <span className="w-1 h-1 rounded-full bg-text-faint" />
              {d.label}
            </button>
          ))}
        </div>
      </Card.Footer>
    </Card>
  );
}
