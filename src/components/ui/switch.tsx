import * as React from "react";
import * as SwitchPrimitive from "@radix-ui/react-switch";
import { cn } from "@/lib/utils";

export const Switch = React.forwardRef<
  React.ElementRef<typeof SwitchPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof SwitchPrimitive.Root>
>(({ className, ...props }, ref) => (
  <SwitchPrimitive.Root
    ref={ref}
    className={cn(
      "inline-flex h-7 w-12 shrink-0 items-center rounded-full bg-line/20 p-0.5 transition-colors disabled:opacity-45 data-[state=checked]:bg-primary",
      className
    )}
    {...props}
  >
    <SwitchPrimitive.Thumb className="size-6 rounded-full bg-white shadow-sm transition-transform data-[state=checked]:translate-x-5 dark:bg-background" />
  </SwitchPrimitive.Root>
));
Switch.displayName = "Switch";
