"use client";

import hotToast, { Toaster as HotToaster } from "react-hot-toast";
import { CheckCircle2, AlertCircle, Info } from "lucide-react";

/**
 * Toast helpers — wraps react-hot-toast so we have one place to control
 * styling and never have to remember icon classNames.
 */
export const toast = {
  success: (message: string) =>
    hotToast.success(message, {
      icon: <CheckCircle2 size={14} className="text-accent" />,
    }),
  error: (message: string) =>
    hotToast.error(message, {
      icon: <AlertCircle size={14} className="text-danger" />,
    }),
  info: (message: string) =>
    hotToast(message, {
      icon: <Info size={14} className="text-info" />,
    }),
  loading: (message: string) => hotToast.loading(message),
  dismiss: (id?: string) => hotToast.dismiss(id),
};

/**
 * Mount this once at the app root (already done in app/layout.tsx).
 * Centralising the styling here means every toast looks the same.
 */
export function Toaster() {
  return (
    <HotToaster
      position="top-right"
      toastOptions={{
        duration: 4000,
        className: "",
        style: {
          background: "rgb(20, 24, 32)",
          color: "rgb(232, 234, 240)",
          border: "1px solid rgb(42, 49, 72)",
          fontSize: "13px",
          padding: "10px 14px",
          borderRadius: "8px",
        },
        success: { iconTheme: { primary: "rgb(0, 229, 160)", secondary: "#000" } },
        error: { iconTheme: { primary: "rgb(255, 82, 82)", secondary: "#000" } },
      }}
    />
  );
}
