import { useState, useEffect, useRef, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Pin, Trash2, X } from "lucide-react";
import { StickyNote, StickyNoteColor } from "@/types/planner";
import { generateUUID } from "@/lib/uuid";
import { cn } from "@/lib/utils";

const PINBOARD_STYLES = `
  @import url('https://fonts.googleapis.com/css2?family=Caveat:wght@400;600;700&display=swap');

  .sticky-note {
    position: absolute;
    cursor: grab;
    transform-origin: center top;
    box-shadow: 2px 3px 8px rgba(0,0,0,0.25), 0 1px 2px rgba(0,0,0,0.15);
    transition: box-shadow 0.15s ease;
    user-select: none;
  }
  .sticky-note:active { cursor: grabbing; }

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

  .sticky-note-pinned::before {
    background: radial-gradient(circle at 40% 40%, #ff6b6b, #cc2222);
  }

  .sticky-note textarea::placeholder {
    color: rgba(30,20,10,0.4);
  }

  .sticky-note-dragging {
    box-shadow: 6px 10px 24px rgba(0,0,0,0.35) !important;
    z-index: 999 !important;
    opacity: 0.92;
    cursor: grabbing !important;
    transition: none !important;
  }

  .sticky-note:nth-child(odd)  { transform: rotate(-1.2deg); }
  .sticky-note:nth-child(even) { transform: rotate(1.1deg); }
  .sticky-note:nth-child(3n)   { transform: rotate(-0.5deg); }
  .sticky-note:nth-child(4n)   { transform: rotate(1.8deg); }
`;

const NOTE_WIDTH  = 160;
const NOTE_HEIGHT = 150;
const BOARD_HEIGHT = 280;

interface PinBoardProps {
  notes: StickyNote[];
  onNotesChange: (notes: StickyNote[]) => void;
}

const COLOR_OPTIONS: { value: StickyNoteColor; hex: string; label: string }[] = [
  { value: "yellow", hex: "#fef08a", label: "Gelb"   },
  { value: "pink",   hex: "#fbcfe8", label: "Pink"   },
  { value: "blue",   hex: "#bfdbfe", label: "Blau"   },
  { value: "green",  hex: "#bbf7d0", label: "Grün"   },
  { value: "purple", hex: "#e9d5ff", label: "Lila"   },
  { value: "orange", hex: "#fed7aa", label: "Orange" },
];

function getHex(color: StickyNoteColor) {
  return COLOR_OPTIONS.find((c) => c.value === color)?.hex ?? "#fef08a";
}

export function PinBoard({ notes, onNotesChange }: PinBoardProps) {
  const boardRef = useRef<HTMLDivElement>(null);
  const dragging  = useRef<{ id: string; startMouseX: number; startNoteX: number } | null>(null);

  const [isAdding,  setIsAdding]  = useState(false);
  const [addX,      setAddX]      = useState(20);
  const [newText,   setNewText]   = useState("");
  const [newColor,  setNewColor]  = useState<StickyNoteColor>("yellow");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText,  setEditText]  = useState("");

  // ── 24h cleanup on mount ──────────────────────────────────────────────────
  useEffect(() => {
    const LIMIT = 24 * 60 * 60 * 1000;
    const now   = Date.now();
    const active = notes.filter((n) => n.pinned || now - new Date(n.createdAt).getTime() < LIMIT);
    if (active.length !== notes.length) onNotesChange(active);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const boardW  = () => boardRef.current?.clientWidth ?? 800;
  const clampX  = (x: number) => Math.max(0, Math.min(x, boardW() - NOTE_WIDTH - 4));
  const getNoteX = (n: StickyNote) => n.posX ?? 20;

  // ── Click on board → open new-note form ──────────────────────────────────
  const handleBoardClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest(".sticky-note")) return;
    if (isAdding) {
      // Save if content exists, discard if empty
      if (newText.trim()) addNote();
      else setIsAdding(false);
      return;
    }
    const rect = boardRef.current!.getBoundingClientRect();
    setAddX(clampX(e.clientX - rect.left - NOTE_WIDTH / 2));
    setIsAdding(true);
    setEditingId(null);
    setNewText("");
  };

  const addNote = () => {
    if (!newText.trim()) { setIsAdding(false); return; }
    onNotesChange([{
      id: generateUUID(),
      text: newText.trim(),
      color: newColor,
      createdAt: new Date().toISOString(),
      pinned: false,
      posX: addX,
    }, ...notes]);
    setNewText("");
    setNewColor("yellow");
    setIsAdding(false);
  };

  // ── Mouse drag ────────────────────────────────────────────────────────────
  const handleMouseDown = useCallback((e: React.MouseEvent, noteId: string) => {
    if ((e.target as HTMLElement).closest("button,textarea")) return;
    e.preventDefault();
    const note = notes.find((n) => n.id === noteId);
    if (!note) return;

    dragging.current = { id: noteId, startMouseX: e.clientX, startNoteX: getNoteX(note) };
    const el = e.currentTarget as HTMLElement;
    el.classList.add("sticky-note-dragging");

    const onMove = (mv: MouseEvent) => {
      if (!dragging.current) return;
      const newX = clampX(dragging.current.startNoteX + mv.clientX - dragging.current.startMouseX);
      onNotesChange(notes.map((n) => n.id === noteId ? { ...n, posX: newX } : n));
    };
    const onUp = () => {
      el.classList.remove("sticky-note-dragging");
      dragging.current = null;
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup",   onUp);
    };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup",   onUp);
  }, [notes, onNotesChange]);

  // ── Touch drag ────────────────────────────────────────────────────────────
  const handleTouchStart = useCallback((e: React.TouchEvent, noteId: string) => {
    if ((e.target as HTMLElement).closest("button,textarea")) return;
    const note = notes.find((n) => n.id === noteId);
    if (!note) return;
    const startX     = e.touches[0].clientX;
    const startNoteX = getNoteX(note);

    const onMove = (mv: TouchEvent) => {
      mv.preventDefault();
      const newX = clampX(startNoteX + mv.touches[0].clientX - startX);
      onNotesChange(notes.map((n) => n.id === noteId ? { ...n, posX: newX } : n));
    };
    const onEnd = () => {
      window.removeEventListener("touchmove", onMove);
      window.removeEventListener("touchend",  onEnd);
    };
    window.addEventListener("touchmove", onMove, { passive: false });
    window.addEventListener("touchend",  onEnd);
  }, [notes, onNotesChange]);

  // ── Note actions ──────────────────────────────────────────────────────────
  const deleteNote  = (id: string) => onNotesChange(notes.filter((n) => n.id !== id));
  const togglePin   = (id: string) => onNotesChange(notes.map((n) => n.id === id ? { ...n, pinned: !n.pinned } : n));
  const changeColor = (id: string, color: StickyNoteColor) => onNotesChange(notes.map((n) => n.id === id ? { ...n, color } : n));
  const startEdit   = (note: StickyNote) => { setEditingId(note.id); setEditText(note.text); };
  const saveEdit    = (id: string) => {
    if (editText.trim()) onNotesChange(notes.map((n) => n.id === id ? { ...n, text: editText.trim() } : n));
    setEditingId(null);
  };

  const sorted = [...notes].sort((a, b) => {
    if (a.pinned && !b.pinned) return -1;
    if (!a.pinned && b.pinned) return  1;
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });

  return (
    <>
      <style>{PINBOARD_STYLES}</style>
      <Card className="card-hover overflow-hidden">
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-xl font-semibold">
            <Pin className="h-5 w-5 text-primary" />
            Pinnwand
            <span className="text-xs font-normal text-muted-foreground ml-1">
              Klicke auf die Fläche um eine Notiz anzuheften · Ziehen zum Verschieben
            </span>
          </CardTitle>
        </CardHeader>

        <CardContent className="p-0">
          <div
            ref={boardRef}
            className="relative bg-muted/30 border-t overflow-hidden cursor-crosshair select-none"
            style={{ height: BOARD_HEIGHT }}
            onClick={handleBoardClick}
          >
            {/* Empty hint */}
            {sorted.length === 0 && !isAdding && (
              <div
                className="absolute inset-0 flex items-center justify-center pointer-events-none"
                style={{ fontFamily: "'Caveat', cursive", fontSize: "1.2rem", color: "rgba(128,128,128,0.35)" }}
              >
                Hier klicken um eine Notiz zu erstellen
              </div>
            )}

            {/* ── New-note form ── */}
            {isAdding && (
              <div
                className="sticky-note rounded-sm p-3 pt-5"
                style={{ left: addX, top: 20, width: NOTE_WIDTH, backgroundColor: getHex(newColor), zIndex: 500 }}
                onClick={(e) => e.stopPropagation()}
              >
                <Textarea
                  autoFocus
                  placeholder="Notiz..."
                  value={newText}
                  onChange={(e) => setNewText(e.target.value)}
                  className="resize-none bg-transparent border-0 p-0 focus-visible:ring-0 w-full min-h-[60px]"
                  style={{ fontFamily: "'Caveat', cursive", fontSize: "1.1rem", lineHeight: "1.4", color: "rgba(30,20,10,0.9)" }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) addNote();
                    if (e.key === "Escape") { if (newText.trim()) addNote(); else setIsAdding(false); }
                  }}
                  onBlur={(e) => {
                    // Don't save if the cancel (X) button was clicked
                    const related = e.relatedTarget as HTMLElement | null;
                    if (related?.dataset?.cancel === "true") {
                      setIsAdding(false);
                      return;
                    }
                    setTimeout(() => {
                      if (newText.trim()) addNote();
                      else setIsAdding(false);
                    }, 150);
                  }}
                />
                <div className="flex items-center gap-1 mt-2 flex-wrap">
                  {COLOR_OPTIONS.map((c) => (
                    <button key={c.value} title={c.label} onClick={() => setNewColor(c.value)}
                      style={{ backgroundColor: c.hex }}
                      className={cn("w-4 h-4 rounded-full border-2 transition-transform",
                        newColor === c.value ? "border-gray-600 scale-125" : "border-white/60")}
                    />
                  ))}
                  <div className="flex-1" />
                  <button data-cancel="true" onClick={() => setIsAdding(false)} className="w-5 h-5 flex items-center justify-center rounded bg-black/10 hover:bg-black/20">
                    <X className="h-3 w-3" />
                  </button>
                  <button onClick={addNote} disabled={!newText.trim()}
                    className="text-[10px] px-1.5 py-0.5 rounded bg-black/20 hover:bg-black/30 font-bold disabled:opacity-30">
                    ✓
                  </button>
                </div>
              </div>
            )}

            {/* ── Existing notes ── */}
            {sorted.map((note, idx) => {
              const isEditing = editingId === note.id;
              return (
                <div
                  key={note.id}
                  className={cn("sticky-note group rounded-sm p-3 pt-5", note.pinned && "sticky-note-pinned")}
                  style={{ left: getNoteX(note), top: 20, width: NOTE_WIDTH, minHeight: NOTE_HEIGHT, backgroundColor: getHex(note.color), zIndex: idx + 1 }}
                  onMouseDown={(e) => !isEditing && handleMouseDown(e, note.id)}
                  onTouchStart={(e) => !isEditing && handleTouchStart(e, note.id)}
                  onClick={(e) => e.stopPropagation()}
                >
                  {/* Top actions */}
                  <div className="absolute top-1 right-1 flex gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity z-30">
                    <button onClick={() => togglePin(note.id)}
                      className={cn("w-5 h-5 rounded flex items-center justify-center bg-black/10 hover:bg-black/20", note.pinned && "bg-red-300/40")}>
                      <Pin className="h-3 w-3" />
                    </button>
                    <button onClick={() => deleteNote(note.id)}
                      className="w-5 h-5 rounded flex items-center justify-center bg-black/10 hover:bg-red-500/50">
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>

                  {/* Color dots */}
                  <div className="absolute bottom-1 left-1 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity z-30">
                    {COLOR_OPTIONS.map((c) => (
                      <button key={c.value} onClick={() => changeColor(note.id, c.value)}
                        style={{ backgroundColor: c.hex }}
                        className={cn("w-3.5 h-3.5 rounded-full border transition-transform shadow-sm",
                          note.color === c.value ? "border-gray-600 scale-125" : "border-white/60")}
                      />
                    ))}
                  </div>

                  {/* Text */}
                  {isEditing ? (
                    <div className="space-y-1">
                      <Textarea autoFocus value={editText}
                        onChange={(e) => setEditText(e.target.value)}
                        className="resize-none min-h-[70px] bg-transparent border-0 p-0 focus-visible:ring-0 w-full"
                        style={{ fontFamily: "'Caveat', cursive", fontSize: "1.1rem", lineHeight: "1.4", color: "rgba(30,20,10,0.9)" }}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) saveEdit(note.id);
                          if (e.key === "Escape") setEditingId(null);
                        }}
                      />
                      <div className="flex justify-end gap-1">
                        <button onClick={() => setEditingId(null)} className="text-[10px] px-1.5 py-0.5 rounded bg-black/10 hover:bg-black/20">✕</button>
                        <button onClick={() => saveEdit(note.id)} className="text-[10px] px-1.5 py-0.5 rounded bg-black/20 hover:bg-black/30 font-bold">✓</button>
                      </div>
                    </div>
                  ) : (
                    <p className="whitespace-pre-wrap cursor-text leading-snug"
                      style={{ fontFamily: "'Caveat', cursive", fontSize: "1.1rem", color: "rgba(30,20,10,0.85)" }}
                      onDoubleClick={() => startEdit(note)}>
                      {note.text}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </>
  );
}
