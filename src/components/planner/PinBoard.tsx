import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Pin, Plus, Trash2, X } from "lucide-react";
import { StickyNote, StickyNoteColor } from "@/types/planner";
import { generateUUID } from "@/lib/uuid";
import { cn } from "@/lib/utils";

// Inject handwriting font + board texture styles
const PINBOARD_STYLES = `
  @import url('https://fonts.googleapis.com/css2?family=Caveat:wght@400;600;700&display=swap');

  .pinboard-font {
    font-family: 'Caveat', cursive;
  }

  .pinboard-surface {
    background-color: #8B6914;
    background-image:
      repeating-linear-gradient(
        0deg,
        transparent,
        transparent 28px,
        rgba(0,0,0,0.07) 28px,
        rgba(0,0,0,0.07) 29px
      ),
      repeating-linear-gradient(
        90deg,
        transparent,
        transparent 28px,
        rgba(0,0,0,0.05) 28px,
        rgba(0,0,0,0.05) 29px
      ),
      url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='300' height='300'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.75' numOctaves='4' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Crect width='300' height='300' filter='url(%23noise)' opacity='0.15'/%3E%3C/svg%3E");
    border: 6px solid #6B4F0A;
    box-shadow: inset 0 2px 8px rgba(0,0,0,0.3), 0 4px 16px rgba(0,0,0,0.25);
  }

  .dark .pinboard-surface {
    background-color: #5C440D;
    border-color: #3D2D06;
  }

  .sticky-note {
    position: relative;
    transform-origin: center top;
    box-shadow:
      2px 3px 8px rgba(0,0,0,0.25),
      0 1px 2px rgba(0,0,0,0.15);
    transition: transform 0.15s ease, box-shadow 0.15s ease;
  }

  .sticky-note::before {
    content: '';
    position: absolute;
    top: -8px;
    left: 50%;
    transform: translateX(-50%);
    width: 14px;
    height: 14px;
    background: radial-gradient(circle at 40% 40%, #e8e0d0, #c4b090);
    border-radius: 50%;
    box-shadow: 0 1px 3px rgba(0,0,0,0.4), inset 0 1px 1px rgba(255,255,255,0.6);
    z-index: 10;
  }

  .sticky-note:hover {
    transform: scale(1.03) rotate(0.5deg);
    box-shadow:
      4px 6px 16px rgba(0,0,0,0.3),
      0 2px 4px rgba(0,0,0,0.2);
    z-index: 20;
  }

  .sticky-note-pinned::before {
    background: radial-gradient(circle at 40% 40%, #ff6b6b, #cc2222);
  }

  .sticky-note:nth-child(odd) { transform: rotate(-1.2deg); }
  .sticky-note:nth-child(even) { transform: rotate(1.1deg); }
  .sticky-note:nth-child(3n) { transform: rotate(-0.5deg); }
  .sticky-note:nth-child(4n) { transform: rotate(1.8deg); }
  .sticky-note:nth-child(odd):hover { transform: rotate(-1.2deg) scale(1.03); }
  .sticky-note:nth-child(even):hover { transform: rotate(1.1deg) scale(1.03); }

  .sticky-note-tape {
    position: absolute;
    top: -6px;
    left: 50%;
    transform: translateX(-50%);
    width: 40px;
    height: 12px;
    background: rgba(255,255,230,0.55);
    border: 1px solid rgba(200,200,150,0.4);
    border-radius: 1px;
  }
`;

interface PinBoardProps {
  notes: StickyNote[];
  onNotesChange: (notes: StickyNote[]) => void;
}

const COLOR_OPTIONS: { value: StickyNoteColor; bg: string; border: string; hex: string; label: string }[] = [
  { value: "yellow",  bg: "bg-[#fef08a]",  border: "border-[#eab308]/40", hex: "#fef08a", label: "Gelb"   },
  { value: "pink",    bg: "bg-[#fbcfe8]",  border: "border-[#ec4899]/40", hex: "#fbcfe8", label: "Pink"   },
  { value: "blue",    bg: "bg-[#bfdbfe]",  border: "border-[#3b82f6]/40", hex: "#bfdbfe", label: "Blau"   },
  { value: "green",   bg: "bg-[#bbf7d0]",  border: "border-[#22c55e]/40", hex: "#bbf7d0", label: "Grün"   },
  { value: "purple",  bg: "bg-[#e9d5ff]",  border: "border-[#a855f7]/40", hex: "#e9d5ff", label: "Lila"   },
  { value: "orange",  bg: "bg-[#fed7aa]",  border: "border-[#f97316]/40", hex: "#fed7aa", label: "Orange" },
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

  // Auto-remove notes older than 24h (pinned notes are exempt)
  const now = Date.now();
  const TWENTY_FOUR_HOURS = 24 * 60 * 60 * 1000;
  const activeNotes = notes.filter((n) => {
    if (n.pinned) return true;
    return now - new Date(n.createdAt).getTime() < TWENTY_FOUR_HOURS;
  });
  if (activeNotes.length !== notes.length) {
    // Defer state update to avoid React render-cycle issues
    setTimeout(() => onNotesChange(activeNotes), 0);
  }

  // Pinned notes first, then by creation date
  const sorted = [...activeNotes].sort((a, b) => {
    if (a.pinned && !b.pinned) return -1;
    if (!a.pinned && b.pinned) return 1;
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });

  return (
    <>
      <style>{PINBOARD_STYLES}</style>
      <Card className="card-hover overflow-hidden">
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
        <CardContent className="p-0">

          {/* New note form */}
          {isAdding && (
            <div className="mx-4 mb-4 border-2 border-dashed border-muted-foreground/30 rounded-xl p-3 space-y-3 bg-muted/20">
              <Textarea
                autoFocus
                placeholder="Notiz schreiben..."
                value={newText}
                onChange={(e) => setNewText(e.target.value)}
                className={cn(
                  "resize-none min-h-[80px] text-lg bg-transparent border-0 focus-visible:ring-0 pinboard-font",
                  getNoteStyle(newColor).bg
                )}
                style={{ fontFamily: "'Caveat', cursive", fontSize: "1.2rem" }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && e.metaKey) addNote();
                  if (e.key === "Escape") setIsAdding(false);
                }}
              />
              <div className="flex items-center gap-2">
                {COLOR_OPTIONS.map((c) => (
                  <button
                    key={c.value}
                    title={c.label}
                    onClick={() => setNewColor(c.value)}
                    style={{ backgroundColor: c.hex }}
                    className={cn(
                      "w-6 h-6 rounded-full border-2 transition-transform shadow-sm",
                      newColor === c.value ? "border-foreground scale-125" : "border-white/60"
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

          {/* Pinboard surface */}
          <div className="pinboard-surface min-h-[180px] p-6 pt-8">
            {sorted.length === 0 && !isAdding ? (
              <div className="text-center py-6 pinboard-font" style={{ fontFamily: "'Caveat', cursive", color: "rgba(255,255,255,0.5)", fontSize: "1.3rem" }}>
                Noch keine Notizen — klicke auf "+ Notiz"
              </div>
            ) : (
              <div className="grid gap-y-8 gap-x-5 grid-cols-2 sm:grid-cols-3 lg:grid-cols-4">
                {sorted.map((note) => {
                  const style = getNoteStyle(note.color);
                  const isEditing = editingId === note.id;
                  return (
                    <div
                      key={note.id}
                      className={cn(
                        "sticky-note group rounded-sm p-3 pt-4 min-h-[120px] relative",
                        note.pinned && "sticky-note-pinned",
                        style.bg
                      )}
                      style={{ backgroundColor: style.hex }}
                    >
                      {/* Hover actions */}
                      <div className="absolute top-1 right-1 flex gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity z-30">
                        <button
                          title={note.pinned ? "Loslösen" : "Anpinnen"}
                          onClick={() => togglePin(note.id)}
                          className="w-5 h-5 rounded flex items-center justify-center bg-black/10 hover:bg-black/20"
                        >
                          <Pin className="h-3 w-3" />
                        </button>
                        <button
                          onClick={() => deleteNote(note.id)}
                          className="w-5 h-5 rounded flex items-center justify-center bg-black/10 hover:bg-red-500/60"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>

                      {/* Color dots on hover */}
                      <div className="absolute bottom-1 left-1 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity z-30">
                        {COLOR_OPTIONS.map((c) => (
                          <button
                            key={c.value}
                            title={c.label}
                            onClick={() => changeColor(note.id, c.value)}
                            style={{ backgroundColor: c.hex }}
                            className={cn(
                              "w-3.5 h-3.5 rounded-full border transition-transform shadow-sm",
                              note.color === c.value ? "border-foreground scale-125" : "border-white/60"
                            )}
                          />
                        ))}
                      </div>

                      {/* Note text */}
                      {isEditing ? (
                        <div className="space-y-1">
                          <Textarea
                            autoFocus
                            value={editText}
                            onChange={(e) => setEditText(e.target.value)}
                            className="resize-none min-h-[80px] bg-transparent border-0 p-0 focus-visible:ring-0 w-full"
                            style={{ fontFamily: "'Caveat', cursive", fontSize: "1.15rem", lineHeight: "1.5" }}
                            onKeyDown={(e) => {
                              if (e.key === "Enter" && e.metaKey) saveEdit(note.id);
                              if (e.key === "Escape") setEditingId(null);
                            }}
                          />
                          <div className="flex justify-end gap-1">
                            <button onClick={() => setEditingId(null)} className="text-xs px-2 py-0.5 rounded bg-black/10 hover:bg-black/20">✕</button>
                            <button onClick={() => saveEdit(note.id)} className="text-xs px-2 py-0.5 rounded bg-black/20 hover:bg-black/30 font-semibold">✓</button>
                          </div>
                        </div>
                      ) : (
                        <p
                          className="whitespace-pre-wrap cursor-pointer leading-snug"
                          style={{ fontFamily: "'Caveat', cursive", fontSize: "1.15rem", color: "rgba(30,20,10,0.85)" }}
                          onClick={() => startEdit(note)}
                        >
                          {note.text}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </>
  );
}
