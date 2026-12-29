import * as React from "react";
import * as SelectPrimitive from "@radix-ui/react-select";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { popClass } from "./dropdown-menu";
import { fieldClass } from "./input";

interface SelectProps<T extends string> {
  value: T | undefined;
  onValueChange: (value: NoInfer<T>) => void;
  options: { value: NoInfer<T>; label: React.ReactNode }[];
  placeholder?: string;
  className?: string;
  id?: string;
  "aria-label"?: string;
}

export function Select<T extends string>({ value, onValueChange, options, placeholder, className, ...props }: SelectProps<T>) {
  return (
    <SelectPrimitive.Root value={value ?? ""} onValueChange={(v) => v && onValueChange(v as T)}>
      <SelectPrimitive.Trigger
        {...props}
        className={cn(fieldClass, "flex h-10 items-center justify-between gap-2 text-left data-[placeholder]:text-muted-foreground [&>span]:truncate", className)}
      >
        <SelectPrimitive.Value placeholder={placeholder} />
        <ChevronDown className="size-4 shrink-0 text-muted-foreground" strokeWidth={1.5} />
      </SelectPrimitive.Trigger>
      <SelectPrimitive.Portal>
        <SelectPrimitive.Content position="popper" sideOffset={6} className={cn(popClass, "max-h-72 min-w-[--radix-select-trigger-width]")}>
          <SelectPrimitive.Viewport>
            {options.map((o) => (
              <SelectPrimitive.Item
                key={o.value}
                value={o.value}
                className="flex min-h-10 cursor-pointer select-none items-center justify-between gap-4 rounded-lg px-3 py-2 text-sm outline-none data-[highlighted]:bg-line/5"
              >
                <SelectPrimitive.ItemText>{o.label}</SelectPrimitive.ItemText>
                <SelectPrimitive.ItemIndicator><Check className="size-4 text-primary" /></SelectPrimitive.ItemIndicator>
              </SelectPrimitive.Item>
            ))}
          </SelectPrimitive.Viewport>
        </SelectPrimitive.Content>
      </SelectPrimitive.Portal>
    </SelectPrimitive.Root>
  );
}
