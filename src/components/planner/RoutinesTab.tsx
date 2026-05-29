import { generateUUID } from "@/lib/uuid";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Plus, Trash2, Sun, Moon, CheckCircle2, Pencil, ClipboardList } from "lucide-react";
import { Routine, FamilyMember, RoutineTime, ChildTask } from "@/types/planner";
import { cn } from "@/lib/utils";
import { MemberSelect, MemberAvatar } from "./MemberSelect";
import { RoutineEditDialog } from "./RoutineEditDialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface RoutinesTabProps {
  members: FamilyMember[];
  routines: Routine[];
  onRoutinesChange: (routines: Routine[]) => void;
  childTasks: ChildTask[];
  onChildTasksChange: (tasks: ChildTask[]) => void;
}

export function RoutinesTab({ members, routines, onRoutinesChange, childTasks, onChildTasksChange }: RoutinesTabProps) {
  const [newRoutineTitle, setNewRoutineTitle] = useState("");
  const [newRoutineTime, setNewRoutineTime] = useState<RoutineTime>("morning");
  const [editingRoutine, setEditingRoutine] = useState<Routine | null>(null);
  const [newTaskTitle, setNewTaskTitle] = useState("");

  // Only show children in the member select for routines
  const childMembers = members.filter((m) => m.isChild);
  const onlyChildId = childMembers.length === 1 ? childMembers[0].id : undefined;
  const defaultTaskAssignee = members.length === 1 ? members[0].id : undefined;

  const [newRoutineAssignee, setNewRoutineAssignee] = useState<string | undefined>(onlyChildId);
  const [newTaskAssignee, setNewTaskAssignee] = useState<string | undefined>(onlyChildId);

  const addRoutine = (title?: string) => {
    const routineTitle = title || newRoutineTitle.trim();
    if (routineTitle) {
      const newRoutine: Routine = {
        id: generateUUID(),
        title: routineTitle,
        completed: false,
        createdAt: new Date(),
        assignedTo: newRoutineAssignee,
        routineTime: newRoutineTime,
      };
      onRoutinesChange([newRoutine, ...routines]);
      if (!title) {
        setNewRoutineTitle("");
        setNewRoutineAssignee(onlyChildId);
      }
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

  // Extended template pool — more suggestions than shown at once
  const ROUTINE_TEMPLATES_EXTENDED = {
    morning: [
      "Zähne putzen", "Anziehen", "Frühstücken", "Schultasche packen",
      "Bett machen", "Haare kämmen", "Gesicht waschen", "Frühstück abräumen",
      "Jacke anziehen", "Schuhe anziehen", "Vitamintablette nehmen",
    ],
    evening: [
      "Zähne putzen", "Schlafanzug anziehen", "Schultasche für morgen packen",
      "Zimmer aufräumen", "Buch lesen", "Gute Nacht sagen", "Duschen",
      "Hausaufgaben erledigt?", "Trinkflasche befüllen", "Wecker stellen",
      "Handy weglegen",
    ],
  };

  const getTemplatesForTime = (time: RoutineTime) => {
    const allTemplates = ROUTINE_TEMPLATES_EXTENDED[time];
    const timeRoutines = routines.filter((r) => r.routineTime === time);

    // A template is "used" when it exists for ALL children
    const usedTemplates = allTemplates.filter((template) => {
      if (childMembers.length === 0) return false;
      return childMembers.every((child) =>
        timeRoutines.some((r) =>
          r.title.toLowerCase() === template.toLowerCase() &&
          r.assignedTo === child.id
        )
      );
    });

    // Filter out used templates and show max 6
    const available = allTemplates.filter((t) => !usedTemplates.includes(t));
    return available.slice(0, 6);
  };

  const renderRoutineList = (items: Routine[], emptyMessage: string, time: RoutineTime) => {
    const completedCount = items.filter((r) => r.completed).length;
    const pendingCount = items.length - completedCount;
    const templates = getTemplatesForTime(time);

    return (
      <div className="space-y-4">
        {/* Quick add templates */}
        <div className="flex flex-wrap gap-2">
          {templates.map((template) => (
            <Button
              key={template}
              variant="outline"
              size="sm"
              className="text-xs"
              onClick={() => {
                const newRoutine: Routine = {
                  id: generateUUID(),
                  title: template,
                  completed: false,
                  createdAt: new Date(),
                  assignedTo: newRoutineAssignee,
                  routineTime: time,
                };
                onRoutinesChange([newRoutine, ...routines]);
              }}
            >
              <Plus className="h-3 w-3 mr-1" />
              {template}
            </Button>
          ))}
        </div>

        {items.length > 0 && (
          <div className="flex items-center justify-between text-sm text-muted-foreground border-b pb-3">
            <span>
              {pendingCount} ausstehend, {completedCount} erledigt
            </span>
            {completedCount > 0 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={clearCompleted}
                className="text-muted-foreground hover:text-destructive"
              >
                Erledigte löschen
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
                      placeholder="Kind zuweisen..."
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
      {childMembers.length > 0 && (
        <>
        <Card className="card-hover">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-lg font-semibold">
            <Sun className="h-5 w-5 text-primary" />
            Kinder-Routinen
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <Input
              placeholder="Neue Routine hinzufügen..."
              value={newRoutineTitle}
              onChange={(e) => setNewRoutineTitle(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && addRoutine()}
              className="flex-1 min-w-[200px]"
            />
            <MemberSelect
              members={childMembers}
              value={newRoutineAssignee}
              onValueChange={setNewRoutineAssignee}
              placeholder="Kind zuweisen..."
            />
            <Tabs value={newRoutineTime} onValueChange={(v) => setNewRoutineTime(v as RoutineTime)} className="w-auto">
              <TabsList className="h-10">
                <TabsTrigger value="morning" className="gap-1 px-3">
                  <Sun className="h-4 w-4" />
                  <span className="hidden sm:inline">Morgens</span>
                </TabsTrigger>
                <TabsTrigger value="evening" className="gap-1 px-3">
                  <Moon className="h-4 w-4" />
                  <span className="hidden sm:inline">Abends</span>
                </TabsTrigger>
              </TabsList>
            </Tabs>
            <Button onClick={() => addRoutine()} className="gap-1">
              <Plus className="h-4 w-4" />
              Hinzufügen
            </Button>
          </div>

          <Tabs defaultValue="morning" className="w-full">
            <TabsList className="w-full grid grid-cols-2">
              <TabsTrigger value="morning" className="gap-2">
                <Sun className="h-4 w-4" />
                Morgens ({morningRoutines.length})
              </TabsTrigger>
              <TabsTrigger value="evening" className="gap-2">
                <Moon className="h-4 w-4" />
                Abends ({eveningRoutines.length})
              </TabsTrigger>
            </TabsList>
            <TabsContent value="morning" className="mt-4">
              {renderRoutineList(morningRoutines, "Noch keine Morgenroutinen. Füge oben eine hinzu!", "morning")}
            </TabsContent>
            <TabsContent value="evening" className="mt-4">
              {renderRoutineList(eveningRoutines, "Noch keine Abendroutinen. Füge oben eine hinzu!", "evening")}
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      <RoutineEditDialog
        routine={editingRoutine}
        members={childMembers}
        open={!!editingRoutine}
        onOpenChange={(open) => !open && setEditingRoutine(null)}
        onSave={updateRoutine}
      />
        </>
      )}

      {/* One-time Child Tasks */}
      <Card className="card-hover">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-lg font-semibold">
            <ClipboardList className="h-5 w-5 text-primary" />
            Tagesaufgaben
            <span className="text-sm font-normal text-muted-foreground ml-1">
              (für alle Familienmitglieder, kein Reset)
            </span>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {members.length === 0 ? (
            <p className="text-center text-muted-foreground py-4">
              Noch keine Familienmitglieder hinzugefügt.
            </p>
          ) : (
            <>
              <div className="flex flex-wrap gap-2">
                <Input
                  placeholder="Neue Aufgabe hinzufügen..."
                  value={newTaskTitle}
                  onChange={(e) => setNewTaskTitle(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && newTaskTitle.trim()) {
                      const isChildAssignee = members.find(m => m.id === newTaskAssignee)?.isChild ?? false;
                      onChildTasksChange([
                        { id: generateUUID(), title: newTaskTitle.trim(), completed: false, createdAt: new Date(), assignedTo: newTaskAssignee, earnsStar: isChildAssignee },
                        ...childTasks,
                      ]);
                      setNewTaskTitle("");
                      setNewTaskAssignee(defaultTaskAssignee);
                    }
                  }}
                  className="flex-1 min-w-[200px]"
                />
                <MemberSelect
                  members={members}
                  value={newTaskAssignee}
                  onValueChange={setNewTaskAssignee}
                  placeholder="Zuweisen an..."
                />
                <Button
                  onClick={() => {
                    if (newTaskTitle.trim()) {
                      const isChildAssignee = members.find(m => m.id === newTaskAssignee)?.isChild ?? false;
                      onChildTasksChange([
                        { id: generateUUID(), title: newTaskTitle.trim(), completed: false, createdAt: new Date(), assignedTo: newTaskAssignee, earnsStar: isChildAssignee },
                        ...childTasks,
                      ]);
                      setNewTaskTitle("");
                      setNewTaskAssignee(defaultTaskAssignee);
                    }
                  }}
                  className="gap-1"
                >
                  <Plus className="h-4 w-4" />
                  Hinzufügen
                </Button>
              </div>

              {childTasks.length === 0 ? (
                <div className="text-center py-8">
                  <ClipboardList className="h-10 w-10 text-muted-foreground/40 mx-auto mb-3" />
                  <p className="text-muted-foreground">Keine Tagesaufgaben. Diese werden nicht täglich zurückgesetzt.</p>
                </div>
              ) : (
                <>
                  {childTasks.filter(t => t.completed).length > 0 && (
                    <div className="flex justify-end">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => onChildTasksChange(childTasks.filter(t => !t.completed))}
                        className="text-muted-foreground hover:text-destructive"
                      >
                        Erledigte löschen
                      </Button>
                    </div>
                  )}
                  <ul className="space-y-2">
                    {childTasks.map((task, index) => {
                      const assignee = getMemberById(task.assignedTo);
                      return (
                        <li
                          key={task.id}
                          className={cn(
                            "flex items-center gap-3 p-3 rounded-lg transition-all animate-slide-in",
                            task.completed ? "bg-secondary/50" : "bg-muted"
                          )}
                          style={{ animationDelay: `${index * 30}ms` }}
                        >
                          <Checkbox
                            checked={task.completed}
                            onCheckedChange={() =>
                              onChildTasksChange(childTasks.map(t => t.id === task.id ? { ...t, completed: !t.completed } : t))
                            }
                            className="h-5 w-5"
                          />
                          {assignee && <MemberAvatar member={assignee} size="sm" />}
                          <span className={cn("flex-1 font-medium transition-all", task.completed && "list-item-done")}>
                            {task.title}
                          </span>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-muted-foreground hover:text-destructive"
                            onClick={() => onChildTasksChange(childTasks.filter(t => t.id !== task.id))}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </li>
                      );
                    })}
                  </ul>
                </>
              )}
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}