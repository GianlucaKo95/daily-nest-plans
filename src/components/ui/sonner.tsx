import { Toaster as Sonner } from "sonner";

export const Toaster = () => (
  <Sonner
    position="top-center"
    offset="calc(env(safe-area-inset-top, 0px) + 12px)"
    toastOptions={{
      unstyled: true,
      classNames: {
        toast: "flex w-full items-center gap-3 rounded-xl bg-foreground px-4 py-3 font-sans text-sm text-background shadow-float",
        title: "font-medium",
        description: "opacity-75",
        content: "flex-1",
        actionButton: "-my-1 shrink-0 rounded-md bg-background/15 px-3 py-2 font-medium",
        error: "!bg-destructive !text-destructive-foreground",
        icon: "hidden",
      },
    }}
  />
);
