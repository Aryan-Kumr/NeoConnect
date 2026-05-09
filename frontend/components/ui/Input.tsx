"use client";

import { InputHTMLAttributes, forwardRef, useId } from "react";
import { cn } from "@/lib/utils";

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
  leftIcon?: React.ReactNode;
  rightSlot?: React.ReactNode;
}

/**
 * Input — labelled, error-aware text field.
 *
 * Refinements vs the previous version:
 *   - Focus ring is 2px @ 25% opacity (was 3px @ 12%) → tighter, not glowing
 *   - Background subtly lifts to `surface-elevated` on focus → tactile
 *   - Hover lightens border so the field reads as interactive
 *   - Label uses Inter medium with positive tracking → quieter than uppercase
 *
 * The error state turns the border red and replaces the helper line.
 */
export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, hint, leftIcon, rightSlot, id, className, ...rest }, ref) => {
    const generatedId = useId();
    const inputId = id || generatedId;
    const helperId = `${inputId}-helper`;
    const hasError = !!error;

    return (
      <div className="w-full">
        {label && (
          <label
            htmlFor={inputId}
            className="block text-[12px] font-medium text-text-secondary mb-1.5"
          >
            {label}
          </label>
        )}

        <div className="relative">
          {leftIcon && (
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-text-faint pointer-events-none">
              {leftIcon}
            </span>
          )}

          <input
            id={inputId}
            ref={ref}
            aria-invalid={hasError}
            aria-describedby={hint || error ? helperId : undefined}
            className={cn(
              // Base
              "w-full h-10 bg-surface-alt rounded-lg",
              "text-text-primary text-[13px] leading-tight",
              "px-3 outline-none",
              "placeholder:text-text-faint",
              "transition-[border-color,box-shadow,background-color] duration-150 ease-[cubic-bezier(0.32,0.72,0,1)]",
              // Border layer (no halo glow)
              "border",
              // Slot adjustments
              leftIcon && "pl-9",
              rightSlot && "pr-10",
              // States
              hasError
                ? cn(
                    "border-danger/50",
                    "focus:border-danger focus:bg-surface-elevated",
                    "focus:shadow-[0_0_0_2px_rgba(229,72,77,0.20)]"
                  )
                : cn(
                    "border-border-bright",
                    "hover:border-text-faint",
                    "focus:border-accent focus:bg-surface-elevated",
                    "focus:shadow-input-focus"
                  ),
              "disabled:opacity-60 disabled:cursor-not-allowed",
              className
            )}
            {...rest}
          />

          {rightSlot && (
            <span className="absolute right-1.5 top-1/2 -translate-y-1/2">
              {rightSlot}
            </span>
          )}
        </div>

        {(error || hint) && (
          <p
            id={helperId}
            className={cn(
              "mt-1.5 text-[12px] leading-snug",
              hasError ? "text-danger" : "text-text-muted"
            )}
          >
            {error || hint}
          </p>
        )}
      </div>
    );
  }
);

Input.displayName = "Input";
