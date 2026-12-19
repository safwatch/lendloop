import { cn } from "@/lib/utils";
import { cva, type VariantProps } from "class-variance-authority";
import type React from "react";

const decorIconVariants = cva(
  "pointer-events-none absolute z-10 h-4 w-2 shrink-0 overflow-visible rounded-full bg-[var(--bg)]",
  {
    variants: {
      position: {
        "top-left":
          "top-0 left-0 -translate-x-[calc(50%+0.5px)] -translate-y-[calc(50%+0.5px)]",
        "top-right":
          "top-0 right-0 translate-x-[calc(50%+0.5px)] -translate-y-[calc(50%+0.5px)]",
        "bottom-right":
          "right-0 bottom-0 translate-x-[calc(50%+0.5px)] translate-y-[calc(50%+0.5px)]",
        "bottom-left":
          "bottom-0 left-0 -translate-x-[calc(50%+0.5px)] translate-y-[calc(50%+0.5px)]",
      },
    },
    defaultVariants: {
      position: "top-left",
    },
  }
);

type DecorIconProps = React.ComponentProps<"svg"> &
  VariantProps<typeof decorIconVariants>;

export function DecorIcon({ position, className, ...props }: DecorIconProps) {
  return (
    <svg
      aria-hidden="true"
      className={cn(decorIconVariants({ position, className }))}
      fill="none"
      strokeWidth="1.5"
      viewBox="0 0 12 24"
      xmlns="http://www.w3.org/2000/svg"
      {...props}
    >
      <path d="M6 5v14" stroke="var(--accent)" strokeLinecap="round" />
    </svg>
  );
}
