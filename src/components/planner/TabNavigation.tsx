import { CalendarDays, Sun, ShoppingCart, Users, LayoutDashboard, UtensilsCrossed, Gift } from "lucide-react";
import { cn } from "@/lib/utils";

export type TabType = "dashboard" | "calendar" | "routines" | "rewards" | "shopping" | "meals" | "family";

interface TabNavigationProps {
  activeTab: TabType;
  onTabChange: (tab: TabType) => void;
}

const tabs = [
  { id: "dashboard" as const, label: "Übersicht",   icon: LayoutDashboard },
  { id: "calendar"  as const, label: "Kalender",    icon: CalendarDays },
  { id: "routines"  as const, label: "Routinen",    icon: Sun },
  { id: "rewards"   as const, label: "Belohnungen", icon: Gift },
  { id: "shopping"  as const, label: "Einkaufen",   icon: ShoppingCart },
  { id: "meals"     as const, label: "Mahlzeiten",  icon: UtensilsCrossed },
  { id: "family"    as const, label: "Familie",     icon: Users },
];

export function TabNavigation({ activeTab, onTabChange }: TabNavigationProps) {
  return (
    <>
      {/* ── Desktop: horizontal nav in header ── */}
      <nav className="hidden md:flex gap-1.5 p-1 bg-card rounded-xl shadow-sm border">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => onTabChange(tab.id)}
              className={cn(
                "flex items-center gap-2 px-3 py-2 rounded-lg font-semibold text-sm transition-all duration-200",
                isActive ? "tab-active" : "tab-inactive"
              )}
            >
              <Icon className="h-4 w-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </nav>

      {/* ── Mobile: fixed bottom tab bar ── */}
      <nav
        className="md:hidden"
        style={{
          position: "fixed",
          bottom: 0,
          left: 0,
          right: 0,
          zIndex: 9999,
          display: "flex",
          alignItems: "stretch",
          borderTop: "1px solid hsl(var(--border))",
          background: "hsl(var(--card) / 0.97)",
          backdropFilter: "blur(12px)",
          WebkitBackdropFilter: "blur(12px)",
          paddingBottom: "env(safe-area-inset-bottom, 0px)",
          height: "64px",
        }}
      >
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => onTabChange(tab.id)}
              style={{ flex: 1 }}
              className={cn(
                "flex flex-col items-center justify-center gap-0.5 py-2 px-0.5 min-w-0 transition-all duration-200",
                isActive
                  ? "text-primary border-t-2 border-primary bg-primary/5"
                  : "text-muted-foreground border-t-2 border-transparent"
              )}
            >
              <Icon className="h-5 w-5 shrink-0" />
              <span className="text-[0.6rem] font-semibold truncate w-full text-center leading-tight">
                {tab.label}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Spacer so content isn't hidden behind fixed nav on mobile */}
      <div className="md:hidden" style={{ height: "64px" }} />
    </>
  );
}
