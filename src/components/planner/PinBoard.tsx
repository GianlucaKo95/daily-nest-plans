import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Pin, Plus, Trash2, X } from "lucide-react";
import { StickyNote, StickyNoteColor } from "@/types/planner";
import { generateUUID } from "@/lib/uuid";
import { cn } from "@/lib/utils";

interface PinBoardProps {
  notes: StickyNote[];
  onNotesChange: (notes: StickyNote[]) => void;
}

const COLOR_OPTIONS: { value: StickyNoteColor; bg: string; border: string; label: string }[] = [
  { value: "yellow",  bg: "bg-yellow-100 dark:bg-yellow-900/40",  border: "border-yellow-300 dark:border-yellow-700", label: "Gelb"   },
  { value: "pink",    bg: "bg-pink-100 dark:bg-pink-900/40",      border: "border-pink-300 dark:border-pink-700",     label: "Pink"   },
  { value: "blue",    bg: "bg-blue-100 dark:bg-blue-900/40",      border: "border-blue-300 dark:border-blue-700",     label: "Blau"   },
  { value: "green",   bg: "bg-green-100 dark:bg-green-900/40",    border: "border-green-300 dark:border-green-700",   label: "Grün"   },
  { value: "purple",  bg: "bg-purple-100 dark:bg-purple-900/40",  border: "border-purple-300 dark:border-purple-700", label: "Lila"   },
  { value: "orange",  bg: "bg-orange-100 dark:bg-orange-900/40",  border: "border-orange-300 dark:border-orange-700", label: "Orange" },
];

function getNoteStyle(color: StickyNoteColor) {
  return COLOR_OPTIONS.find((c) => c.value === color) ?? COLOR_OPTIONS[0];
}

export function PinBoard({ notes, onNotesChange }: PinBoardProps) {
  const [isAdding, setIsAdding] = useState(false);
  const [newText, setNewText] = useState("");
  const [newColor, setNewColor] = useState<StickyNoteColor>("yellow");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState("");

  const addNote = () => {
    if (!newText.trim()) return;
    const note: StickyNote = {
      id: generateUUID(),
      text: newText.trim(),
      color: newColor,
      createdAt: new Date().toISOString(),
      pinned: false,
    };
    onNotesChange([note, ...notes]);
    setNewText("");
    setNewColor("yellow");
    setIsAdding(false);
  };

  const deleteNote = (id: string) => {
    onNotesChange(notes.filter((n) => n.id !== id));
  };

  const togglePin = (id: string) => {
    onNotesChange(notes.map((n) => n.id === id ? { ...n, pinned: !n.pinned } : n));
  };

  const startEdit = (note: StickyNote) => {
    setEditingId(note.id);
    setEditText(note.text);
  };

  const saveEdit = (id: string) => {
    if (!editText.trim()) return;
    onNotesChange(notes.map((n) => n.id === id ? { ...n, text: editText.trim() } : n));
    setEditingId(null);
  };

  const changeColor = (id: string, color: StickyNoteColor) => {
    onNotesChange(notes.map((n) => n.id === id ? { ...n, color } : n));
  };

  // Pinned notes first, then by creation date
  const sorted = [...notes].sort((a, b) => {
    if (a.pinned && !b.pinned) return -1;
    if (!a.pinned && b.pinned) return 1;
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });

  return (
    <Card className="card-hover">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-xl font-semibold">
            <Pin className="h-5 w-5 text-primary" />
            Pinnwand
          </CardTitle>
          <Button
            size="sm"
            variant="outline"
            className="gap-1"
            onClick={() => { setIsAdding(true); setEditingId(null); }}
          >
            <Plus className="h-4 w-4" />
            Notiz
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">

        {/* New note form */}
        {isAdding && (
          <div className="border rounded-xl p-3 space-y-3 bg-muted/40">
            <Textarea
              autoFocus
              placeholder="Notiz schreiben..."
              value={newText}
              onChange={(e) => setNewText(e.target.value)}
              className="resize-none text-sm min-h-[80px]"
              onKeyDown={(e) => {
                if (e.key === "Enter" && e.metaKey) addNote();
                if (e.key === "Escape") setIsAdding(false);
              }}
            />
            {/* Color picker */}
            <div className="flex items-center gap-2">
              {COLOR_OPTIONS.map((c) => (
                <button
                  key={c.value}
                  title={c.label}
                  onClick={() => setNewColor(c.value)}
                  className={cn(
                    "w-6 h-6 rounded-full border-2 transition-transform",
                    c.bg,
                    newColor === c.value ? "border-foreground scale-125" : "border-transparent"
                  )}
                />
              ))}
              <div className="flex-1" />
              <Button variant="ghost" size="sm" onClick={() => setIsAdding(false)}>
                <X className="h-4 w-4" />
              </Button>
              <Button size="sm" onClick={addNote} disabled={!newText.trim()}>
                Anheften
              </Button>
            </div>
          </div>
        )}

        {/* Notes grid */}
        {sorted.length === 0 && !isAdding ? (
          <div className="text-center py-8 text-muted-foreground text-sm">
            <Pin className="h-8 w-8 mx-auto mb-2 opacity-30" />
            Noch keine Notizen — klicke auf "+ Notiz" um eine anzuheften.
          </div>
        ) : (
          <div className="grid gap-3 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
            {sorted.map((note) => {
              const style = getNoteStyle(note.color);
              const isEditing = editingId === note.id;
              return (
                <div
                  key={note.id}
                  className={cn(
                    "relative rounded-xl border-2 p-3 space-y-2 group transition-shadow hover:shadow-md",
                    style.bg,
                    style.border,
                    note.pinned && "ring-2 ring-primary/40"
                  )}
                >
                  {/* Actions */}
                  <div className="flex items-center justify-between gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    {/* Color dots */}
                    <div className="flex gap-1">
                      {COLOR_OPTIONS.map((c) => (
                        <button
                          key={c.value}
                          title={c.label}
                          onClick={() => changeColor(note.id, c.value)}
                          className={cn(
                            "w-4 h-4 rounded-full border transition-transform",
                            c.bg,
                            note.color === c.value ? "border-foreground scale-125" : "border-transparent"
                          )}
                        />
                      ))}
                    </div>
                    <div className="flex gap-1">
                      <Button
                        size="icon"
                        variant="ghost"
                        className={cn("h-6 w-6", note.pinned && "text-primary opacity-100")}
                        title={note.pinned ? "Loslösen" : "Anpinnen"}
                        onClick={() => togglePin(note.id)}
                      >
                        <Pin className="h-3 w-3" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-6 w-6 text-destructive"
                        onClick={() => deleteNote(note.id)}
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>

                  {/* Note text */}
                  {isEditing ? (
                    <div className="space-y-2">
                      <Textarea
                        autoFocus
                        value={editText}
                        onChange={(e) => setEditText(e.target.value)}
                        className="resize-none text-sm min-h-[60px] bg-transparent border-0 p-0 focus-visible:ring-0"
                        onKeyDown={(e) => {
                          if (e.key === "Enter" && e.metaKey) saveEdit(note.id);
                          if (e.key === "Escape") setEditingId(null);
                        }}
                      />
                      <div className="flex justify-end gap-1">
                        <Button size="sm" variant="ghost" onClick={() => setEditingId(null)}>Abbrechen</Button>
                        <Button size="sm" onClick={() => saveEdit(note.id)}>Speichern</Button>
                      </div>
                    </div>
                  ) : (
                    <p
                      className="text-sm whitespace-pre-wrap cursor-pointer leading-relaxed"
                      onClick={() => startEdit(note)}
                    >
                      {note.text}
                    </p>
                  )}

                  {/* Pinned indicator */}
                  {note.pinned && (
                    <Pin className="absolute top-2 right-2 h-3 w-3 text-primary opacity-60" />
                  )}
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
