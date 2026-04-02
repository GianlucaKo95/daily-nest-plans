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
    <nav className="flex gap-2 p-1 bg-card rounded-xl shadow-sm border">
      {tabs.map((tab) => {
        const Icon = tab.icon;
        const isActive = activeTab === tab.id;
        
        return (
          <button
            key={tab.id}
            onClick={() => onTabChange(tab.id)}
            className={cn(
              "flex items-center gap-2 px-4 py-2.5 rounded-lg font-semibold text-sm transition-all duration-200",
              isActive ? "tab-active" : "tab-inactive"
            )}
          >
            <Icon className="h-4 w-4" />
            <span className="hidden sm:inline">{tab.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
