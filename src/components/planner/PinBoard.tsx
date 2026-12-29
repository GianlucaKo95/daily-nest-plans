import { useState } from "react";
import { Pin, Plus } from "lucide-react";
import type { StickyNote, StickyNoteColor, Updater } from "@/types/planner";
import { cn } from "@/lib/utils";
import { generateUUID } from "@/lib/uuid";
import { Button } from "@/components/ui/button";
import { Dialog, DialogBody, DialogContent, DialogFooter } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { SwitchRow } from "./parts";

const PAPER: Record<StickyNoteColor, { hex: string; label: string }> = {
  yellow: { hex: "#F8E9A1", label: "Gelb" }, pink: { hex: "#F3CDD6", label: "Rosa" }, blue: { hex: "#C9DCEF", label: "Blau" },
  green: { hex: "#CFE3C4", label: "Grün" }, purple: { hex: "#DCD1EA", label: "Lila" }, orange: { hex: "#F5D3AE", label: "Orange" },
};
const INK = "#26282C";
const DAY = 24 * 60 * 60 * 1000;

/** Notes stay for a day unless they are pinned. */
export const isCurrentNote = (n: StickyNote, now = Date.now()) =>
  !!n.pinned || now - new Date(n.createdAt).getTime() < DAY;

export function PinBoard({ notes, setNotes, className, slim }: {
  notes: StickyNote[]; setNotes: Updater<StickyNote[]>; className?: string;
  slim?: boolean; // one row without a heading
}) {
  const [draft, setDraft] = useState<StickyNote | null>(null);
  const [open, setOpen] = useState(false);

  const edit = (note?: StickyNote) => {
    setDraft(note ?? { id: "", text: "", color: "yellow", createdAt: new Date().toISOString() });
    setOpen(true);
  };
  const save = () => {
    if (!draft?.text.trim()) return;
    const note = { ...draft, text: draft.text.trim() };
    setNotes((prev) => (note.id ? prev.map((n) => (n.id === note.id ? note : n)) : [{ ...note, id: generateUUID() }, ...prev]));
    setOpen(false);
  };

  const sorted = notes.filter((n) => isCurrentNote(n)).sort((a, b) =>
    Number(!!b.pinned) - Number(!!a.pinned) || new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );

  return (
    <section className={className}>
      {!slim && <div className="flex h-12 items-center justify-between pl-1">
        <h2 className="text-base">Pinnwand</h2>
        <Button variant="ghost" size="sm" onClick={() => edit()}><Plus />Notiz</Button>
      </div>}
      {sorted.length === 0 && !slim ? (
        <button
          type="button" onClick={() => edit()}
          className="flex h-24 w-full items-center justify-center rounded-xl border border-dashed !border-line/20 text-muted-foreground transition-colors hover:bg-line/[0.03]"
        >
          Kurze Nachricht für alle anheften
        </button>
      ) : (
        <div className={cn("no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 pb-4 pt-2 lg:mx-0 lg:flex-wrap lg:px-1", slim && "pb-2")}>
          {sorted.map((n, i) => (
            <button
              key={n.id} type="button" onClick={() => edit(n)}
              className={cn(
                "relative flex h-36 w-40 shrink-0 flex-col rounded-sm p-3 pt-4 text-left shadow-[0_6px_10px_-6px_rgb(30_32_36/0.35)]",
                slim && "h-[5.5rem] w-44 pt-3"
              )}
              style={{ backgroundColor: PAPER[n.color]?.hex, color: INK, rotate: `${[-1.2, 0.8, -0.4, 1.4][i % 4]}deg` }}
            >
              {n.pinned && <Pin aria-label="Angepinnt" className="absolute right-2 top-2 !size-4 opacity-60" />}
              <span className={cn("line-clamp-5 whitespace-pre-wrap break-words font-hand text-[1.3125rem] leading-[1.15]", slim && "line-clamp-3")}>{n.text}</span>
            </button>
          ))}
          {slim && (
            <button
              type="button" onClick={() => edit()}
              className="flex h-[5.5rem] w-32 shrink-0 items-center justify-center gap-2 rounded-lg border border-dashed !border-line/20 text-sm text-soft"
            >
              <Plus />Notiz
            </button>
          )}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent title={draft?.id ? "Notiz bearbeiten" : "Neue Notiz"} className="sm:max-w-md">
          {draft && (
            <>
              <DialogBody>
                <Textarea
                  autoFocus aria-label="Text" placeholder="Paket liegt bei den Nachbarn" value={draft.text}
                  onChange={(e) => setDraft({ ...draft, text: e.target.value })}
                  className="min-h-36 border-0 p-4 font-hand !text-[1.5rem] leading-[1.2] placeholder:text-[#26282C]/50"
                  style={{ backgroundColor: PAPER[draft.color]?.hex, color: INK }}
                />
                <div className="flex gap-2" role="radiogroup" aria-label="Farbe">
                  {(Object.keys(PAPER) as StickyNoteColor[]).map((c) => (
                    <button
                      key={c} type="button" role="radio" aria-checked={draft.color === c} aria-label={PAPER[c].label}
                      onClick={() => setDraft({ ...draft, color: c })}
                      className={cn("size-10 rounded-lg border border-black/10", draft.color === c && "outline outline-2 outline-offset-2 outline-primary")}
                      style={{ backgroundColor: PAPER[c].hex }}
                    />
                  ))}
                </div>
                <SwitchRow
                  label="Angepinnt lassen" hint="Sonst verschwindet die Notiz nach 24 Stunden"
                  checked={!!draft.pinned} onChange={(pinned) => setDraft({ ...draft, pinned })}
                />
              </DialogBody>
              <DialogFooter>
                {draft.id && (
                  <Button variant="danger" className="-ml-3 mr-auto" onClick={() => { setNotes((p) => p.filter((n) => n.id !== draft.id)); setOpen(false); }}>
                    Löschen
                  </Button>
                )}
                <Button variant="outline" onClick={() => setOpen(false)}>Abbrechen</Button>
                <Button onClick={save} disabled={!draft.text.trim()}>{draft.id ? "Speichern" : "Anheften"}</Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
}
