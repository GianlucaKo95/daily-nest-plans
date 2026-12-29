import * as React from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

export const Dialog = DialogPrimitive.Root;

export const overlayClass =
  "fixed inset-0 z-50 bg-black/40 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0";

/** A sheet from the bottom on phones, a centred window on larger screens. */
export const panelClass =
  "fixed inset-x-0 bottom-[--keyboard] z-50 mx-auto flex max-h-[calc(92dvh-var(--keyboard))] w-full max-w-lg flex-col rounded-t-2xl bg-card shadow-float outline-none duration-200 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:slide-in-from-bottom-8 data-[state=closed]:slide-out-to-bottom-8 sm:bottom-auto sm:top-1/2 sm:max-h-[86dvh] sm:-translate-y-1/2 sm:rounded-2xl sm:data-[state=open]:slide-in-from-bottom-2 sm:data-[state=closed]:slide-out-to-bottom-2";

interface DialogContentProps extends React.ComponentPropsWithoutRef<typeof DialogPrimitive.Content> {
  title: string;
}

export const DialogContent = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Content>,
  DialogContentProps
>(({ className, title, children, ...props }, ref) => (
  <DialogPrimitive.Portal>
    <DialogPrimitive.Overlay className={overlayClass} />
    <DialogPrimitive.Content ref={ref} aria-describedby={undefined} className={cn(panelClass, className)} {...props}>
      <div className="flex items-center justify-between gap-4 pb-2 pl-5 pr-3 pt-3">
        <DialogPrimitive.Title className="truncate text-lg font-medium">{title}</DialogPrimitive.Title>
        <DialogPrimitive.Close
          aria-label="Schließen"
          className="flex size-10 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-line/5 hover:text-foreground"
        >
          <X className="size-[1.125rem]" strokeWidth={1.5} />
        </DialogPrimitive.Close>
      </div>
      {children}
    </DialogPrimitive.Content>
  </DialogPrimitive.Portal>
));
DialogContent.displayName = "DialogContent";

export const DialogBody = ({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
  <div className={cn("min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain px-5 pb-5 pt-1", className)} {...props} />
);

export const DialogFooter = ({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
  <div
    className={cn(
      "flex items-center justify-end gap-2 border-t px-5 pt-3 pb-[max(12px,env(safe-area-inset-bottom))]",
      className
    )}
    {...props}
  />
);
