import * as React from "react";
import { cn } from "@/lib/utils";

export const fieldClass =
  "w-full rounded-lg border border-line/15 bg-card px-3 text-[0.9375rem] placeholder:text-muted-foreground transition-colors hover:border-line/25 focus-visible:border-primary focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary disabled:opacity-50";

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => <input ref={ref} className={cn(fieldClass, "h-10", className)} {...props} />
);
Input.displayName = "Input";
