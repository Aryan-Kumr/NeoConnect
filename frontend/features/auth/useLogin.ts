"use client";

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";

export interface LoginFieldErrors {
  email?: string;
  password?: string;
  form?: string; // top-level error not tied to a field
}

/**
 * useLogin — encapsulates everything the login form needs.
 *
 * - Holds email/password state.
 * - Calls the auth context's login.
 * - Maps server validation errors into per-field messages.
 * - Redirects to the dashboard on success.
 *
 * The component just renders inputs bound to these values and calls submit.
 */
export function useLogin(redirectTo: string = "/dashboard") {
  const router = useRouter();
  const { login } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<LoginFieldErrors>({});
  const [submitting, setSubmitting] = useState(false);

  const setDemoCredentials = useCallback((demoEmail: string) => {
    setEmail(demoEmail);
    setPassword("Password123!");
    setErrors({});
  }, []);

  const submit = useCallback(
    async (e?: React.FormEvent) => {
      e?.preventDefault();
      setErrors({});

      // Quick client-side checks (UX, not security — server still validates)
      const next: LoginFieldErrors = {};
      if (!email.trim()) next.email = "Email is required";
      else if (!/^\S+@\S+\.\S+$/.test(email)) next.email = "Enter a valid email";
      if (!password) next.password = "Password is required";
      if (Object.keys(next).length > 0) {
        setErrors(next);
        return;
      }

      setSubmitting(true);
      try {
        await login(email, password);
        router.replace(redirectTo);
      } catch (err: any) {
        const status = err?.response?.status;
        const data = err?.response?.data;

        // 400 from Zod validate middleware comes with details: { email, password }
        if (status === 400 && data?.details) {
          setErrors({
            email: data.details.email,
            password: data.details.password,
            form: data.details.email || data.details.password ? undefined : data.error,
          });
        } else if (status === 401) {
          setErrors({ form: "Invalid email or password" });
        } else if (status === 429) {
          setErrors({ form: "Too many attempts — please try again in a few minutes" });
        } else {
          setErrors({
            form:
              data?.error ||
              "Couldn't reach the server. Check your connection and try again.",
          });
        }
      } finally {
        setSubmitting(false);
      }
    },
    [email, password, login, router, redirectTo]
  );

  return {
    email,
    password,
    setEmail,
    setPassword,
    errors,
    submitting,
    submit,
    setDemoCredentials,
  };
}
