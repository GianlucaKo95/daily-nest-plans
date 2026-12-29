import { useId, type FormEvent, type ReactNode } from "react";
import { Check, ChevronRight, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";

/** A sheet of paper with a heading. */
export function Section({ title, meta, action, onOpen, children, className, flush }: {
  title?: string; meta?: ReactNode; action?: ReactNode; onOpen?: () => void;
  children?: ReactNode; className?: string; flush?: boolean;
}) {
  const heading = title && (
    <>
      <h2 className="text-base">{title}</h2>
      {meta && <span className="text-sm tabular-nums text-muted-foreground">{meta}</span>}
    </>
  );
  return (
    <section className={cn("rounded-xl border bg-card shadow-card", className)}>
      {(title || action) && (
        <div className="flex min-h-14 items-center justify-between gap-3 pl-4 pr-2">
          {onOpen ? (
            <button type="button" onClick={onOpen} className="group flex min-h-10 min-w-0 flex-1 items-center gap-2 text-left">
              {heading}
              <ChevronRight className="ml-auto mr-2 !size-4 text-muted-foreground transition-colors group-hover:text-foreground" />
            </button>
          ) : (
            <div className="flex min-w-0 items-baseline gap-2">{heading}</div>
          )}
          {action}
        </div>
      )}
      <div className={cn(!flush && "px-4 pb-4", !title && !flush && "pt-4")}>{children}</div>
    </section>
  );
}

export function Segmented<T extends string>({ value, onChange, options, label, className }: {
  value: T; onChange: (value: NoInfer<T>) => void; options: { value: NoInfer<T>; label: string }[]; label: string; className?: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className={cn("no-scrollbar flex max-w-full gap-0.5 overflow-x-auto rounded-lg bg-muted p-0.5", className)}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            "h-9 flex-1 whitespace-nowrap rounded-lg px-2 text-sm transition-colors sm:px-3",
            value === o.value ? "bg-card font-medium shadow-card dark:bg-line/10" : "text-soft hover:text-foreground"
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Field({ label, hint, children, className }: {
  label: string; hint?: string; children: (id: string) => ReactNode; className?: string;
}) {
  const id = useId();
  return (
    <div className={cn("min-w-0 space-y-1.5", className)}>
      <Label htmlFor={id}>{label}</Label>
      {children(id)}
      {hint && <p className="text-sm text-muted-foreground">{hint}</p>}
    </div>
  );
}

export function SwitchRow({ label, hint, checked, onChange, disabled }: {
  label: string; hint?: string; checked: boolean; onChange: (v: boolean) => void; disabled?: boolean;
}) {
  const id = useId();
  return (
    <div className="flex items-center justify-between gap-4">
      <div className="min-w-0">
        <Label htmlFor={id} className="text-[0.9375rem] font-normal text-foreground">{label}</Label>
        {hint && <p className="text-sm text-muted-foreground">{hint}</p>}
      </div>
      <Switch id={id} checked={checked} onCheckedChange={onChange} disabled={disabled} />
    </div>
  );
}

export const Empty = ({ children, className }: { children: ReactNode; className?: string }) => (
  <p className={cn("text-muted-foreground", className)}>{children}</p>
);

/** Round tick for lists. The whole row is the hit area, so this is only the mark. */
export const Tick = ({ done, className }: { done: boolean; className?: string }) => (
  <span
    aria-hidden
    className={cn(
      "flex size-[1.375rem] shrink-0 items-center justify-center rounded-full border-[1.5px] transition-colors",
      done ? "border-primary bg-primary text-primary-foreground" : "border-line/30",
      className
    )}
  >
    {done && <Check className="!size-3.5 !stroke-[2.5]" />}
  </span>
);

/** One line to add something to a list. */
export function AddRow({ placeholder, value, onChange, onAdd, children }: {
  placeholder: string; value: string; onChange: (v: string) => void; onAdd: () => void; children?: ReactNode;
}) {
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (value.trim()) onAdd();
  };
  return (
    <form onSubmit={submit} className="flex gap-2">
      <Input aria-label={placeholder} placeholder={placeholder} value={value} onChange={(e) => onChange(e.target.value)} enterKeyHint="done" />
      {children}
      <Button type="submit" size="icon" variant={value.trim() ? "default" : "outline"} aria-label="Hinzufügen">
        <Plus />
      </Button>
    </form>
  );
}
