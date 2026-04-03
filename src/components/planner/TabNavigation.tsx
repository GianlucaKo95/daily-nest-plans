import { CalendarDays, Sun, ShoppingCart, Users, LayoutDashboard, UtensilsCrossed, Gift } from "lucide-react";
import { cn } from "@/lib/utils";

export type TabType = "dashboard" | "calendar" | "routines" | "rewards" | "shopping" | "meals" | "family";

interface TabNavigationProps {
  activeTab: TabType;
  onTabChange: (tab: TabType) => void;
}

const tabs = [
  { id: "dashboard" as const, label: "Übersicht", icon: LayoutDashboard },
  { id: "calendar" as const, label: "Kalender", icon: CalendarDays },
  { id: "routines" as const, label: "Routinen", icon: Sun },
  { id: "rewards" as const, label: "Belohnungen", icon: Gift },
  { id: "shopping" as const, label: "Einkaufen", icon: ShoppingCart },
  { id: "meals" as const, label: "Mahlzeiten", icon: UtensilsCrossed },
  { id: "family" as const, label: "Familie", icon: Users },
];

export function TabNavigation({ activeTab, onTabChange }: TabNavigationProps) {
  return (
    <>
      {/* Desktop: horizontal nav in header */}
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

      {/* Mobile/Tablet: fixed bottom tab bar for kiosk mode */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-card/95 backdrop-blur-md border-t safe-bottom flex justify-around items-stretch">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => onTabChange(tab.id)}
              className={cn(
                "flex flex-col items-center justify-center gap-0.5 py-2 px-1 flex-1 text-[0.65rem] font-semibold transition-all duration-200 min-w-0",
                isActive
                  ? "text-primary border-t-2 border-primary bg-primary/5"
                  : "text-muted-foreground hover:text-primary"
              )}
            >
              <Icon className="h-5 w-5 shrink-0" />
              <span className="truncate w-full text-center leading-tight">{tab.label}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
}
