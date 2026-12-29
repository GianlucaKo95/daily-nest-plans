import { createContext, useContext, type ReactNode } from "react";
import { CalendarDays, CloudOff, House, ListChecks, Settings, ShoppingBasket, Soup, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { useWall } from "@/lib/wall";
import { useHasPendingChanges } from "@/lib/syncStatus";

export type TabType = "dashboard" | "calendar" | "routines" | "shopping" | "meals" | "family";

const TABS: { id: TabType; label: string; icon: LucideIcon }[] = [
  { id: "dashboard", label: "Heute", icon: House },
  { id: "calendar", label: "Kalender", icon: CalendarDays },
  { id: "routines", label: "Aufgaben", icon: ListChecks },
  { id: "shopping", label: "Einkauf", icon: ShoppingBasket },
  { id: "meals", label: "Essen", icon: Soup },
];

const FAMILY = { id: "family" as const, label: "Familie", icon: Settings };

interface ShellState {
  active: TabType;
  onNavigate: (tab: TabType) => void;
  familyName: string;
  familyPhoto?: string;
  offline: boolean;
}

const ShellContext = createContext<ShellState | null>(null);

/** Mark of the app: a calendar sheet with one pen stroke per person. */
export const Mark = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 32 32" aria-hidden className={className}>
    <rect x="3" y="4" width="26" height="25" rx="6" fill="rgb(var(--card))" stroke="rgb(var(--line) / 0.3)" strokeWidth="1.5" />
    <path d="M3.5 11h25" stroke="rgb(var(--line) / 0.3)" strokeWidth="1.5" />
    <g strokeWidth="3" strokeLinecap="round">
      <path d="M9 16v7" stroke="#2B63C6" /><path d="M14 16v4" stroke="#C4453C" />
      <path d="M18.5 18v6" stroke="#C98613" /><path d="M23.5 16v5" stroke="#2F8351" />
    </g>
  </svg>
);

const FamilyPicture = ({ photo, className }: { photo?: string; className?: string }) =>
  photo ? <img src={photo} alt="" className={cn("rounded-lg object-cover", className)} /> : <Mark className={className} />;

export function Shell({ children, ...state }: ShellState & { children: ReactNode }) {
  const { active, onNavigate, familyName, familyPhoto } = state;
  const wall = useWall();
  return (
    <ShellContext.Provider value={state}>
      <div className="min-h-dvh pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)] lg:grid lg:grid-cols-[15rem_minmax(0,1fr)]">
        <aside className="sticky top-0 hidden h-dvh flex-col gap-6 border-r px-3 py-5 lg:flex">
          <div className="flex items-center gap-3 px-2">
            <FamilyPicture photo={familyPhoto} className="size-9" />
            <span className="truncate font-medium">{familyName}</span>
          </div>
          <nav aria-label="Bereiche" className="flex flex-1 flex-col gap-0.5">
            {TABS.map((t) => <SideItem key={t.id} {...t} active={active === t.id} onClick={() => onNavigate(t.id)} />)}
            <div className="mt-auto">
              <SyncNote always className="px-3 pb-3" />
              <SideItem id="family" label="Familie" icon={Settings} active={active === "family"} onClick={() => onNavigate("family")} />
            </div>
          </nav>
        </aside>

        <main className="mx-auto w-full max-w-[90rem] px-4 pb-[calc(var(--tabbar)+env(safe-area-inset-bottom)+24px)] lg:px-8 lg:pb-12">
          {children}
        </main>

        <nav
          aria-label="Bereiche"
          className="fixed inset-x-0 bottom-0 z-40 flex border-t bg-card pb-[env(safe-area-inset-bottom)] lg:hidden"
        >
          {(wall ? [...TABS, FAMILY] : TABS).map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              aria-current={active === id ? "page" : undefined}
              onClick={() => onNavigate(id)}
              className={cn(
                "flex h-[--tabbar] flex-1 flex-col items-center justify-center gap-1 text-xs transition-colors",
                active === id ? "font-medium text-primary" : "text-muted-foreground"
              )}
            >
              <Icon className="!size-[1.375rem]" />
              {label}
            </button>
          ))}
        </nav>
      </div>
    </ShellContext.Provider>
  );
}

function SideItem({ label, icon: Icon, active, onClick }: {
  id: TabType; label: string; icon: LucideIcon; active: boolean; onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-current={active ? "page" : undefined}
      onClick={onClick}
      className={cn(
        "flex h-10 w-full items-center gap-3 rounded-lg px-3 text-[0.9375rem] transition-colors",
        active ? "bg-line/[0.07] font-medium" : "text-soft hover:bg-line/5 hover:text-foreground"
      )}
    >
      <Icon className={active ? "text-primary" : "text-muted-foreground"} />
      {label}
    </button>
  );
}

function SyncNote({ className, always }: { className?: string; always?: boolean }) {
  const pending = useHasPendingChanges();
  const shell = useContext(ShellContext);
  // Saving takes a moment, so only a lost connection is worth a note
  const text = shell?.offline && (always || shell.active === "family") ? "Nur auf diesem Gerät" : pending && !navigator.onLine ? "Offline, wird später gespeichert" : null;
  if (!text) return null;
  return (
    <p className={cn("flex items-center gap-2 text-sm text-muted-foreground", className)}>
      <CloudOff className="!size-4" />{text}
    </p>
  );
}

/** `aside` sits next to the title on phones and with the other controls on larger screens. */
export function PageHeader({ title, meta, aside, children }: { title: string; meta?: ReactNode; aside?: ReactNode; children?: ReactNode }) {
  const shell = useContext(ShellContext);
  return (
    <header className="pb-4 pt-[calc(env(safe-area-inset-top)+16px)] lg:pb-6 lg:pt-8">
      <div className="flex min-h-10 flex-wrap items-center gap-x-3 gap-y-3">
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl leading-tight tracking-[-0.01em] lg:text-[1.75rem]">{title}</h1>
          {meta && <div className="mt-0.5 text-soft">{meta}</div>}
        </div>
        <div className="order-1 flex items-center gap-1 lg:order-2">
          {aside}
          <button
            type="button"
            aria-label="Familie und Einstellungen"
            aria-current={shell?.active === "family" ? "page" : undefined}
            onClick={() => shell?.onNavigate("family")}
            className="flex size-10 items-center justify-center rounded-lg lg:hidden"
          >
            <FamilyPicture photo={shell?.familyPhoto} className="size-9" />
          </button>
        </div>
        {children && <div className="order-2 flex w-full flex-wrap items-center gap-2 lg:order-1 lg:w-auto">{children}</div>}
      </div>
      <SyncNote className="pt-2 lg:hidden" />
    </header>
  );
}
