import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Plus, Trash2, Sun, Moon, CheckCircle2, Pencil } from "lucide-react";
import { Routine, FamilyMember, RoutineTime } from "@/types/planner";
import { cn } from "@/lib/utils";
import { MemberSelect, MemberAvatar } from "./MemberSelect";
import { RoutineEditDialog } from "./RoutineEditDialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface RoutinesTabProps {
  members: FamilyMember[];
  routines: Routine[];
  onRoutinesChange: (routines: Routine[]) => void;
}

export function RoutinesTab({ members, routines, onRoutinesChange }: RoutinesTabProps) {
  const [newRoutineTitle, setNewRoutineTitle] = useState("");
  const [newRoutineAssignee, setNewRoutineAssignee] = useState<string | undefined>();
  const [newRoutineTime, setNewRoutineTime] = useState<RoutineTime>("morning");
  const [editingRoutine, setEditingRoutine] = useState<Routine | null>(null);

  // Only show children in the member select for routines
  const childMembers = members.filter((m) => m.isChild);

  const addRoutine = () => {
    if (newRoutineTitle.trim()) {
      const newRoutine: Routine = {
        id: crypto.randomUUID(),
        title: newRoutineTitle.trim(),
        completed: false,
        createdAt: new Date(),
        assignedTo: newRoutineAssignee,
        routineTime: newRoutineTime,
      };
      onRoutinesChange([newRoutine, ...routines]);
      setNewRoutineTitle("");
      setNewRoutineAssignee(undefined);
    }
  };

  const toggleRoutine = (id: string) => {
    onRoutinesChange(
      routines.map((routine) =>
        routine.id === id ? { ...routine, completed: !routine.completed } : routine
      )
    );
  };

  const removeRoutine = (id: string) => {
    onRoutinesChange(routines.filter((routine) => routine.id !== id));
  };

  const updateRoutine = (updatedRoutine: Routine) => {
    onRoutinesChange(
      routines.map((routine) => (routine.id === updatedRoutine.id ? updatedRoutine : routine))
    );
  };

  const updateRoutineAssignee = (id: string, assignedTo: string | undefined) => {
    onRoutinesChange(
      routines.map((routine) =>
        routine.id === id ? { ...routine, assignedTo } : routine
      )
    );
  };

  const clearCompleted = () => {
    onRoutinesChange(routines.filter((routine) => !routine.completed));
  };

  const morningRoutines = routines.filter((r) => r.routineTime === "morning");
  const eveningRoutines = routines.filter((r) => r.routineTime === "evening");

  const getMemberById = (id: string | undefined) => {
    return members.find((m) => m.id === id);
  };

  const renderRoutineList = (items: Routine[], emptyMessage: string) => {
    const completedCount = items.filter((r) => r.completed).length;
    const pendingCount = items.length - completedCount;

    return (
      <div className="space-y-4">
        {items.length > 0 && (
          <div className="flex items-center justify-between text-sm text-muted-foreground border-b pb-3">
            <span>
              {pendingCount} pending, {completedCount} completed
            </span>
            {completedCount > 0 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={clearCompleted}
                className="text-muted-foreground hover:text-destructive"
              >
                Clear completed
              </Button>
            )}
          </div>
        )}

        {items.length === 0 ? (
          <div className="text-center py-8">
            <CheckCircle2 className="h-10 w-10 text-muted-foreground/40 mx-auto mb-3" />
            <p className="text-muted-foreground">{emptyMessage}</p>
          </div>
        ) : (
          <ul className="space-y-2">
            {items.map((routine, index) => {
              const assignee = getMemberById(routine.assignedTo);
              return (
                <li
                  key={routine.id}
                  className={cn(
                    "flex items-center gap-3 p-3 rounded-lg transition-all animate-slide-in",
                    routine.completed ? "bg-secondary/50" : "bg-muted"
                  )}
                  style={{ animationDelay: `${index * 30}ms` }}
                >
                  <Checkbox
                    checked={routine.completed}
                    onCheckedChange={() => toggleRoutine(routine.id)}
                    className={cn(
                      "h-5 w-5",
                      routine.completed && "animate-check-bounce"
                    )}
                  />
                  {assignee && <MemberAvatar member={assignee} size="sm" />}
                  <span
                    className={cn(
                      "flex-1 font-medium transition-all",
                      routine.completed && "list-item-done"
                    )}
                  >
                    {routine.title}
                  </span>
                  {!routine.completed && (
                    <MemberSelect
                      members={childMembers}
                      value={routine.assignedTo}
                      onValueChange={(v) => updateRoutineAssignee(routine.id, v)}
                      placeholder="Assign child..."
                    />
                  )}
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-muted-foreground hover:text-primary"
                    onClick={() => setEditingRoutine(routine)}
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-muted-foreground hover:text-destructive"
                    onClick={() => removeRoutine(routine.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <Card className="card-hover">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-lg font-semibold">
            <Sun className="h-5 w-5 text-primary" />
            Children's Routines
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {childMembers.length === 0 ? (
            <div className="text-center py-8 bg-muted/50 rounded-lg">
              <p className="text-muted-foreground">
                No children added yet. Go to Family tab and mark family members as children to create routines for them.
              </p>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap gap-2">
                <Input
                  placeholder="Add a new routine..."
                  value={newRoutineTitle}
                  onChange={(e) => setNewRoutineTitle(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && addRoutine()}
                  className="flex-1 min-w-[200px]"
                />
                <MemberSelect
                  members={childMembers}
                  value={newRoutineAssignee}
                  onValueChange={setNewRoutineAssignee}
                  placeholder="Assign child..."
                />
                <Tabs value={newRoutineTime} onValueChange={(v) => setNewRoutineTime(v as RoutineTime)} className="w-auto">
                  <TabsList className="h-10">
                    <TabsTrigger value="morning" className="gap-1 px-3">
                      <Sun className="h-4 w-4" />
                      <span className="hidden sm:inline">Morning</span>
                    </TabsTrigger>
                    <TabsTrigger value="evening" className="gap-1 px-3">
                      <Moon className="h-4 w-4" />
                      <span className="hidden sm:inline">Evening</span>
                    </TabsTrigger>
                  </TabsList>
                </Tabs>
                <Button onClick={addRoutine} className="gap-1">
                  <Plus className="h-4 w-4" />
                  Add
                </Button>
              </div>

              <Tabs defaultValue="morning" className="w-full">
                <TabsList className="w-full grid grid-cols-2">
                  <TabsTrigger value="morning" className="gap-2">
                    <Sun className="h-4 w-4" />
                    Morning ({morningRoutines.length})
                  </TabsTrigger>
                  <TabsTrigger value="evening" className="gap-2">
                    <Moon className="h-4 w-4" />
                    Evening ({eveningRoutines.length})
                  </TabsTrigger>
                </TabsList>
                <TabsContent value="morning" className="mt-4">
                  {renderRoutineList(morningRoutines, "No morning routines yet. Add one above!")}
                </TabsContent>
                <TabsContent value="evening" className="mt-4">
                  {renderRoutineList(eveningRoutines, "No evening routines yet. Add one above!")}
                </TabsContent>
              </Tabs>
            </>
          )}
        </CardContent>
      </Card>

      <RoutineEditDialog
        routine={editingRoutine}
        members={childMembers}
        open={!!editingRoutine}
        onOpenChange={(open) => !open && setEditingRoutine(null)}
        onSave={updateRoutine}
      />
    </div>
  );
}
