import * as React from "react";
import * as Menu from "@radix-ui/react-dropdown-menu";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

export const DropdownMenu = Menu.Root;
export const DropdownMenuTrigger = Menu.Trigger;

export const popClass =
  "z-50 overflow-hidden rounded-xl bg-card p-1 shadow-float data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=open]:slide-in-from-top-1";

const itemClass =
  "flex min-h-10 cursor-pointer select-none items-center gap-3 rounded-lg px-3 py-2 text-sm outline-none data-[highlighted]:bg-line/5 data-[disabled]:opacity-45 [&_svg]:size-[18px] [&_svg]:shrink-0 [&_svg]:stroke-[1.5] [&_svg]:text-muted-foreground";

export const DropdownMenuContent = ({ className, ...props }: React.ComponentProps<typeof Menu.Content>) => (
  <Menu.Portal>
    <Menu.Content sideOffset={6} align="end" className={cn(popClass, "min-w-56", className)} {...props} />
  </Menu.Portal>
);

export const DropdownMenuItem = ({ className, ...props }: React.ComponentProps<typeof Menu.Item>) => (
  <Menu.Item className={cn(itemClass, className)} {...props} />
);

export const DropdownMenuCheckboxItem = ({ className, children, ...props }: React.ComponentProps<typeof Menu.CheckboxItem>) => (
  <Menu.CheckboxItem className={cn(itemClass, "justify-between", className)} {...props}>
    {children}
    <Menu.ItemIndicator><Check /></Menu.ItemIndicator>
  </Menu.CheckboxItem>
);

export const DropdownMenuSeparator = () => <Menu.Separator className="mx-3 my-1 border-t" />;
