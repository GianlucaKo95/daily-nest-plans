import { CalendarDays, ListTodo, ShoppingCart, Users, LayoutDashboard, UtensilsCrossed } from "lucide-react";
import { cn } from "@/lib/utils";

export type TabType = "dashboard" | "calendar" | "tasks" | "shopping" | "meals" | "family";

interface TabNavigationProps {
  activeTab: TabType;
  onTabChange: (tab: TabType) => void;
}

const tabs = [
  { id: "dashboard" as const, label: "Dashboard", icon: LayoutDashboard },
  { id: "calendar" as const, label: "Calendar", icon: CalendarDays },
  { id: "tasks" as const, label: "Tasks", icon: ListTodo },
  { id: "shopping" as const, label: "Shopping", icon: ShoppingCart },
  { id: "meals" as const, label: "Meals", icon: UtensilsCrossed },
  { id: "family" as const, label: "Family", icon: Users },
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
