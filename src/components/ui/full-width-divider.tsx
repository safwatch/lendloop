import { cn } from "@/lib/utils";
import type React from "react";

type FullWidthDividerProps = React.ComponentProps<"div"> & {
  position?: "top" | "bottom";
};

export function FullWidthDivider({
  className,
  position,
  ...props
}: FullWidthDividerProps) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute left-1/2 h-px w-screen -translate-x-1/2 bg-[linear-gradient(to_right,transparent,var(--border)_12%,var(--border)_88%,transparent)]",
        position === "top" && "-top-px",
        position === "bottom" && "-bottom-px",
        className
      )}
      {...props}
    />
  );
}
