import * as React from "react";
import { cn } from "@/lib/utils";

// Standard Shadcn UI primitive placeholder for select
export const Select = React.forwardRef<any, any>(
  ({ className, asChild, ...props }, ref) => {
    const Comp = asChild ? "span" : "div";
    return <Comp ref={ref} className={cn("ui-select", className)} {...props} />;
  }
);
export default Select;
