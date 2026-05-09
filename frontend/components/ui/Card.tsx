"use client";

import { HTMLAttributes, forwardRef } from "react";
import { cn } from "@/lib/utils";

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  padding?: "none" | "sm" | "md" | "lg";
  /**
   * `flat`     — default, hairline border, no shadow. Use for inline blocks.
   * `elevated` — sits ABOVE the page (login card, modals). Adds drop shadow,
   *              uses surface-elevated for slight bg contrast.
   */
  variant?: "flat" | "elevated";
}

const paddingMap = {
  none: "",
  sm: "p-3",
  md: "p-5",
  lg: "p-6 sm:p-7",
};

const variantMap = {
  flat: "bg-surface border border-border",
  elevated: "bg-surface-elevated border border-border-bright shadow-card-lift",
};

const CardRoot = forwardRef<HTMLDivElement, CardProps>(
  ({ padding = "md", variant = "flat", className, children, ...rest }, ref) => (
    <div
      ref={ref}
      className={cn("rounded-xl", variantMap[variant], paddingMap[padding], className)}
      {...rest}
    >
      {children}
    </div>
  )
);
CardRoot.displayName = "Card";

const CardHeader = ({ className, ...rest }: HTMLAttributes<HTMLDivElement>) => (
  <div className={cn("mb-5", className)} {...rest} />
);

/**
 * Title — display-weight, tighter tracking. The hierarchy lives here:
 * this is the dominant element on the surface.
 */
const CardTitle = ({ className, ...rest }: HTMLAttributes<HTMLDivElement>) => (
  <div
    className={cn(
      "text-[18px] font-semibold text-text-primary leading-tight tracking-crisp",
      className
    )}
    {...rest}
  />
);

const CardDescription = ({ className, ...rest }: HTMLAttributes<HTMLDivElement>) => (
  <div
    className={cn("text-[13px] text-text-muted mt-1 leading-relaxed", className)}
    {...rest}
  />
);

const CardBody = ({ className, ...rest }: HTMLAttributes<HTMLDivElement>) => (
  <div className={cn("space-y-4", className)} {...rest} />
);

const CardFooter = ({ className, ...rest }: HTMLAttributes<HTMLDivElement>) => (
  <div className={cn("mt-6 pt-5 border-t border-border", className)} {...rest} />
);

export const Card = Object.assign(CardRoot, {
  Header: CardHeader,
  Title: CardTitle,
  Description: CardDescription,
  Body: CardBody,
  Footer: CardFooter,
});
