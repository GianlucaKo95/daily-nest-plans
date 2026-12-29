import type { ReactNode } from "react";
import { Mark } from "@/components/planner/Shell";

/** Frame of every screen before the app itself: one sheet with one task. */
export function EntryScreen({ title, text, children, footer }: {
  title: string; text: string; children: ReactNode; footer?: ReactNode;
}) {
  return (
    <main className="flex min-h-dvh flex-col items-center px-4 pb-[calc(env(safe-area-inset-bottom)+24px)] pt-[calc(env(safe-area-inset-top)+12vh)]">
      <div className="w-full max-w-sm animate-rise">
        <Mark className="size-14" />
        <h1 className="mt-5 text-[1.75rem] leading-tight tracking-[-0.01em]">{title}</h1>
        <p className="mt-1.5 text-soft">{text}</p>
        <div className="mt-6 rounded-xl border bg-card p-5 shadow-card">{children}</div>
        {footer && <div className="mt-4 flex flex-col items-start px-1">{footer}</div>}
      </div>
    </main>
  );
}

export const TextButton = ({ onClick, children }: { onClick: () => void; children: ReactNode }) => (
  <button type="button" onClick={onClick} className="min-h-10 text-sm font-medium text-primary">{children}</button>
);
