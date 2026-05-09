"use client";

import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  description?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  size?: "sm" | "md" | "lg";
  /** Disable escape-to-close */
  staticBackdrop?: boolean;
}

const sizeMap = {
  sm: "max-w-sm",
  md: "max-w-md",
  lg: "max-w-2xl",
};

/**
 * Modal — accessible centred dialog.
 *
 * - Click outside or press Escape to close (unless staticBackdrop).
 * - Body scroll locked while open.
 * - Renders into document.body via a portal so stacking contexts don't trap it.
 */
export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  size = "md",
  staticBackdrop = false,
}: ModalProps) {
  const dialogRef = useRef<HTMLDivElement>(null);

  // Lock body scroll while open
  useEffect(() => {
    if (!open) return;
    const original = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = original;
    };
  }, [open]);

  // Escape to close
  useEffect(() => {
    if (!open || staticBackdrop) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [open, staticBackdrop, onClose]);

  // Focus the dialog when it opens
  useEffect(() => {
    if (open && dialogRef.current) {
      dialogRef.current.focus();
    }
  }, [open]);

  if (!open || typeof document === "undefined") return null;

  const dialog = (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
      onClick={() => !staticBackdrop && onClose()}
      role="presentation"
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? "modal-title" : undefined}
        tabIndex={-1}
        className={cn(
          "w-full bg-surface border border-border rounded-xl p-6 shadow-2xl animate-slide-up outline-none",
          sizeMap[size]
        )}
        onClick={(e) => e.stopPropagation()}
      >
        {(title || description) && (
          <div className="mb-5 flex items-start justify-between gap-4">
            <div>
              {title && (
                <div id="modal-title" className="text-base font-bold">
                  {title}
                </div>
              )}
              {description && (
                <div className="text-xs text-text-muted mt-0.5">{description}</div>
              )}
            </div>
            <button
              onClick={onClose}
              className="text-text-muted hover:text-text-primary transition-colors -mt-1 -mr-1 p-1 rounded hover:bg-surface-alt"
              aria-label="Close"
            >
              <X size={18} />
            </button>
          </div>
        )}

        <div>{children}</div>

        {footer && <div className="mt-6 pt-5 border-t border-border flex justify-end gap-2">{footer}</div>}
      </div>
    </div>
  );

  return createPortal(dialog, document.body);
}
