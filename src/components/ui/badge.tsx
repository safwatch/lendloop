import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-medium",
  {
    variants: {
      variant: {
        default: "border-[var(--border)] bg-[var(--surface-muted)] text-[var(--ink-muted)]",
        available: "border-transparent bg-[var(--ok-bg)] text-[var(--ok-ink)]",
        borrowed: "border-transparent bg-[var(--warn-bg)] text-[var(--warn-ink)]",
        overdue: "border-transparent bg-[var(--danger-bg)] text-[var(--danger-ink)]",
        accent: "border-transparent bg-[var(--accent)] text-[var(--accent-ink)]",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant, className }))} {...props} />;
}
