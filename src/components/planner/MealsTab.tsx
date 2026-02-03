import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Plus, UtensilsCrossed, Trash2, ChevronLeft, ChevronRight } from "lucide-react";
import { MealPlan, MealType, FamilyMember } from "@/types/planner";
import { MemberSelect, MemberAvatar } from "./MemberSelect";
import { format, addDays, startOfWeek, isSameDay } from "date-fns";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

interface MealsTabProps {
  members: FamilyMember[];
  meals: MealPlan[];
  onMealsChange: (meals: MealPlan[]) => void;
}

const mealTypes: { value: MealType; label: string; emoji: string }[] = [
  { value: "breakfast", label: "Breakfast", emoji: "🍳" },
  { value: "lunch", label: "Lunch", emoji: "🥗" },
  { value: "dinner", label: "Dinner", emoji: "🍽️" },
  { value: "snack", label: "Snack", emoji: "🍎" },
];

export function MealsTab({ members, meals, onMealsChange }: MealsTabProps) {
  const [weekStart, setWeekStart] = useState(() => startOfWeek(new Date(), { weekStartsOn: 1 }));
  const [newMeal, setNewMeal] = useState("");
  const [selectedMealType, setSelectedMealType] = useState<MealType>("dinner");
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [selectedMember, setSelectedMember] = useState<string>("");

  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  const addMeal = () => {
    if (!newMeal.trim()) return;

    const meal: MealPlan = {
      id: crypto.randomUUID(),
      date: selectedDate,
      mealType: selectedMealType,
      title: newMeal.trim(),
      assignedTo: selectedMember || undefined,
    };

    onMealsChange([...meals, meal]);
    setNewMeal("");
  };

  const removeMeal = (id: string) => {
    onMealsChange(meals.filter((m) => m.id !== id));
  };

  const getMealsForDay = (date: Date, type: MealType) => {
    return meals.filter(
      (m) => isSameDay(new Date(m.date), date) && m.mealType === type
    );
  };

  const getMemberById = (id: string) => members.find((m) => m.id === id);

  const navigateWeek = (direction: number) => {
    setWeekStart((prev) => addDays(prev, direction * 7));
  };

  return (
    <div className="animate-fade-in space-y-6">
      {/* Add Meal Form */}
      <Card className="card-hover">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-xl font-semibold">
            <UtensilsCrossed className="h-6 w-6 text-primary" />
            Plan a Meal
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col sm:flex-row gap-3">
            <Input
              placeholder="What's cooking?"
              value={newMeal}
              onChange={(e) => setNewMeal(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && addMeal()}
              className="flex-1"
            />
            <Select value={selectedMealType} onValueChange={(v) => setSelectedMealType(v as MealType)}>
              <SelectTrigger className="w-[140px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {mealTypes.map((type) => (
                  <SelectItem key={type.value} value={type.value}>
                    {type.emoji} {type.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Input
              type="date"
              value={format(selectedDate, "yyyy-MM-dd")}
              onChange={(e) => setSelectedDate(new Date(e.target.value))}
              className="w-[160px]"
            />
            <MemberSelect
              members={members}
              value={selectedMember}
              onValueChange={(v) => setSelectedMember(v || "")}
              placeholder="Chef"
            />
            <Button onClick={addMeal} className="gap-2">
              <Plus className="h-4 w-4" />
              Add
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Week Navigation */}
      <div className="flex items-center justify-between">
        <Button variant="outline" size="icon" onClick={() => navigateWeek(-1)}>
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <h2 className="text-lg font-semibold">
          {format(weekStart, "MMM d")} - {format(addDays(weekStart, 6), "MMM d, yyyy")}
        </h2>
        <Button variant="outline" size="icon" onClick={() => navigateWeek(1)}>
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>

      {/* Weekly Meal Grid */}
      <div className="grid grid-cols-1 md:grid-cols-7 gap-4">
        {weekDays.map((day, dayIndex) => (
          <Card
            key={day.toISOString()}
            className={`card-hover ${isSameDay(day, new Date()) ? "ring-2 ring-primary" : ""}`}
          >
            <CardHeader className="pb-2 pt-4 px-3">
              <CardTitle className="text-sm font-semibold text-center">
                <div>{format(day, "EEE")}</div>
                <div className="text-lg">{format(day, "d")}</div>
              </CardTitle>
            </CardHeader>
            <CardContent className="px-2 pb-3 space-y-2">
              {mealTypes.map((type) => {
                const dayMeals = getMealsForDay(day, type.value);
                return (
                  <div key={type.value} className="space-y-1">
                    <div className="text-xs text-muted-foreground font-medium flex items-center gap-1">
                      <span>{type.emoji}</span>
                      <span>{type.label}</span>
                    </div>
                    {dayMeals.length === 0 ? (
                      <div className="text-xs text-muted-foreground/50 italic px-1">—</div>
                    ) : (
                      dayMeals.map((meal, index) => {
                        const member = meal.assignedTo ? getMemberById(meal.assignedTo) : null;
                        return (
                          <div
                            key={meal.id}
                            className="group flex items-center gap-1 p-1.5 bg-muted rounded text-xs animate-slide-in"
                            style={{ animationDelay: `${index * 30}ms` }}
                          >
                            {member && <MemberAvatar member={member} size="xs" />}
                            <span className="flex-1 truncate font-medium">{meal.title}</span>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-5 w-5 opacity-0 group-hover:opacity-100 transition-opacity"
                              onClick={() => removeMeal(meal.id)}
                            >
                              <Trash2 className="h-3 w-3 text-destructive" />
                            </Button>
                          </div>
                        );
                      })
                    )}
                  </div>
                );
              })}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
