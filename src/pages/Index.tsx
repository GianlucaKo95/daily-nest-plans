import { useState } from "react";
import { TabNavigation, TabType } from "@/components/planner/TabNavigation";
import { CalendarTab } from "@/components/planner/CalendarTab";
import { TasksTab } from "@/components/planner/TasksTab";
import { ShoppingTab } from "@/components/planner/ShoppingTab";
import { FamilyTab } from "@/components/planner/FamilyTab";
import { FamilyMember } from "@/types/planner";
import { Users } from "lucide-react";

const Index = () => {
  const [activeTab, setActiveTab] = useState<TabType>("calendar");
  const [familyMembers, setFamilyMembers] = useState<FamilyMember[]>([]);

  const renderActiveTab = () => {
    switch (activeTab) {
      case "calendar":
        return <CalendarTab members={familyMembers} />;
      case "tasks":
        return <TasksTab members={familyMembers} />;
      case "shopping":
        return <ShoppingTab members={familyMembers} />;
      case "family":
        return <FamilyTab members={familyMembers} onMembersChange={setFamilyMembers} />;
      default:
        return <CalendarTab members={familyMembers} />;
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="container mx-auto px-4 py-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-primary flex items-center justify-center">
                <Users className="h-5 w-5 text-primary-foreground" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-foreground">
                  Family Planner
                </h1>
                <p className="text-sm text-muted-foreground">
                  Organize your family life together
                </p>
              </div>
            </div>
            <TabNavigation activeTab={activeTab} onTabChange={setActiveTab} />
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-6">
        {renderActiveTab()}
      </main>
    </div>
  );
};

export default Index;
