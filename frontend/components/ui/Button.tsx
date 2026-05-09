"use client";

import { ButtonHTMLAttributes, forwardRef } from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

type ButtonVariant = "primary" | "secondary" | "outline" | "ghost" | "danger";
type ButtonSize = "sm" | "md" | "lg";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  fullWidth?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

/**
 * Tactile button styling.
 *
 * Each variant follows the same construction:
 *   1. base layer  — fill + text color
 *   2. hover       — lift slightly (color, NOT translate)
 *   3. active      — push down 1px so the click feels physical
 *   4. focus-ring  — accessibility, not decoration
 *
 * The depth comes from a layered shadow: a 1px white inset highlight on
 * top + a 1-2px drop shadow below. No neon glows.
 */
const variantStyles: Record<ButtonVariant, string> = {
  primary: cn(
    "bg-accent text-white",
    "shadow-[inset_0_1px_0_0_rgba(255,255,255,0.10),0_1px_2px_0_rgba(0,0,0,0.35)]",
    "hover:bg-accent-hover hover:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.14),0_2px_4px_0_rgba(0,0,0,0.40)]",
    "active:bg-accent-pressed active:translate-y-px active:shadow-[inset_0_1px_2px_0_rgba(0,0,0,0.20)]"
  ),
  secondary: cn(
    "bg-surface-alt text-text-primary border border-border-bright",
    "shadow-[inset_0_1px_0_0_rgba(255,255,255,0.04)]",
    "hover:bg-surface-elevated hover:border-text-faint",
    "active:translate-y-px"
  ),
  outline: cn(
    "bg-transparent text-text-primary border border-border-bright",
    "hover:border-text-faint hover:bg-surface-alt/50",
    "active:translate-y-px"
  ),
  ghost: cn(
    "bg-transparent text-text-secondary",
    "hover:text-text-primary hover:bg-surface-alt"
  ),
  danger: cn(
    "bg-danger text-white",
    "shadow-[inset_0_1px_0_0_rgba(255,255,255,0.10),0_1px_2px_0_rgba(0,0,0,0.35)]",
    "hover:brightness-110",
    "active:translate-y-px"
  ),
};

const sizeStyles: Record<ButtonSize, string> = {
  sm: "h-7 px-2.5 text-[12px] gap-1.5 rounded-md",
  md: "h-9 px-3.5 text-[13px] gap-2 rounded-lg",
  lg: "h-11 px-5 text-[14px] gap-2 rounded-lg",
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      variant = "primary",
      size = "md",
      loading = false,
      fullWidth = false,
      leftIcon,
      rightIcon,
      disabled,
      className,
      children,
      ...rest
    },
    ref
  ) => {
    const isDisabled = disabled || loading;

    return (
      <button
        ref={ref}
        disabled={isDisabled}
        className={cn(
          "relative inline-flex items-center justify-center font-medium leading-none whitespace-nowrap",
          "transition-all duration-150 ease-[cubic-bezier(0.32,0.72,0,1)]",
          "disabled:opacity-50 disabled:cursor-not-allowed disabled:translate-y-0",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ring focus-visible:ring-offset-2 focus-visible:ring-offset-bg",
          variantStyles[variant],
          sizeStyles[size],
          fullWidth && "w-full",
          className
        )}
        {...rest}
      >
        {loading ? (
          <Loader2
            size={size === "sm" ? 12 : size === "lg" ? 16 : 14}
            className="animate-spin"
          />
        ) : (
          leftIcon
        )}
        {children}
        {!loading && rightIcon}
      </button>
    );
  }
);

Button.displayName = "Button";
