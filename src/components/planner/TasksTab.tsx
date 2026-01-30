import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Plus, Trash2, ListTodo, CheckCircle2, Pencil } from "lucide-react";
import { Task, FamilyMember } from "@/types/planner";
import { cn } from "@/lib/utils";
import { MemberSelect, MemberAvatar } from "./MemberSelect";
import { TaskEditDialog } from "./TaskEditDialog";

interface TasksTabProps {
  members: FamilyMember[];
  tasks: Task[];
  onTasksChange: (tasks: Task[]) => void;
}

export function TasksTab({ members, tasks, onTasksChange }: TasksTabProps) {
  const [newTaskTitle, setNewTaskTitle] = useState("");
  const [newTaskAssignee, setNewTaskAssignee] = useState<string | undefined>();
  const [editingTask, setEditingTask] = useState<Task | null>(null);

  const addTask = () => {
    if (newTaskTitle.trim()) {
      const newTask: Task = {
        id: crypto.randomUUID(),
        title: newTaskTitle.trim(),
        completed: false,
        createdAt: new Date(),
        assignedTo: newTaskAssignee,
      };
      onTasksChange([newTask, ...tasks]);
      setNewTaskTitle("");
      setNewTaskAssignee(undefined);
    }
  };

  const toggleTask = (id: string) => {
    onTasksChange(
      tasks.map((task) =>
        task.id === id ? { ...task, completed: !task.completed } : task
      )
    );
  };

  const removeTask = (id: string) => {
    onTasksChange(tasks.filter((task) => task.id !== id));
  };

  const updateTask = (updatedTask: Task) => {
    onTasksChange(
      tasks.map((task) => (task.id === updatedTask.id ? updatedTask : task))
    );
  };

  const updateTaskAssignee = (id: string, assignedTo: string | undefined) => {
    onTasksChange(
      tasks.map((task) =>
        task.id === id ? { ...task, assignedTo } : task
      )
    );
  };

  const clearCompleted = () => {
    onTasksChange(tasks.filter((task) => !task.completed));
  };

  const completedCount = tasks.filter((task) => task.completed).length;
  const pendingCount = tasks.length - completedCount;

  const getMemberById = (id: string | undefined) => {
    return members.find((m) => m.id === id);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <Card className="card-hover">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-lg font-semibold">
            <ListTodo className="h-5 w-5 text-primary" />
            Family Tasks
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <Input
              placeholder="Add a new task..."
              value={newTaskTitle}
              onChange={(e) => setNewTaskTitle(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && addTask()}
              className="flex-1 min-w-[200px]"
            />
            <MemberSelect
              members={members}
              value={newTaskAssignee}
              onValueChange={setNewTaskAssignee}
            />
            <Button onClick={addTask} className="gap-1">
              <Plus className="h-4 w-4" />
              Add
            </Button>
          </div>

          {tasks.length > 0 && (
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

          {tasks.length === 0 ? (
            <div className="text-center py-12">
              <CheckCircle2 className="h-12 w-12 text-muted-foreground/40 mx-auto mb-3" />
              <p className="text-muted-foreground">
                No tasks yet. Add one above!
              </p>
            </div>
          ) : (
            <ul className="space-y-2">
              {tasks.map((task, index) => {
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
                      onCheckedChange={() => toggleTask(task.id)}
                      className={cn(
                        "h-5 w-5",
                        task.completed && "animate-check-bounce"
                      )}
                    />
                    {assignee && <MemberAvatar member={assignee} size="sm" />}
                    <span
                      className={cn(
                        "flex-1 font-medium transition-all",
                        task.completed && "list-item-done"
                      )}
                    >
                      {task.title}
                    </span>
                    {!task.completed && (
                      <MemberSelect
                        members={members}
                        value={task.assignedTo}
                        onValueChange={(v) => updateTaskAssignee(task.id, v)}
                      />
                    )}
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-muted-foreground hover:text-primary"
                      onClick={() => setEditingTask(task)}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-muted-foreground hover:text-destructive"
                      onClick={() => removeTask(task.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </li>
                );
              })}
            </ul>
          )}
        </CardContent>
      </Card>

      <TaskEditDialog
        task={editingTask}
        members={members}
        open={!!editingTask}
        onOpenChange={(open) => !open && setEditingTask(null)}
        onSave={updateTask}
      />
    </div>
  );
}
