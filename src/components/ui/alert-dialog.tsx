import * as AlertDialog from "@radix-ui/react-alert-dialog";
import { Button } from "./button";
import { overlayClass, panelClass } from "./dialog";

interface ConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
  title: string;
  description: string;
  action?: string;
  harmless?: boolean;
  /** A smaller alternative to the main action. */
  alternative?: { label: string; onSelect: () => void };
}

export function ConfirmDialog({ open, onOpenChange, onConfirm, title, description, action = "Löschen", harmless, alternative }: ConfirmDialogProps) {
  return (
    <AlertDialog.Root open={open} onOpenChange={onOpenChange}>
      <AlertDialog.Portal>
        <AlertDialog.Overlay className={overlayClass} />
        <AlertDialog.Content className={`${panelClass} sm:max-w-sm`}>
          <div className="space-y-2 p-5">
            <AlertDialog.Title className="text-lg font-medium">{title}</AlertDialog.Title>
            <AlertDialog.Description className="text-soft">{description}</AlertDialog.Description>
          </div>
          <div className="flex flex-wrap justify-end gap-2 px-5 pb-[max(20px,env(safe-area-inset-bottom))]">
            <AlertDialog.Cancel asChild><Button variant="outline">Abbrechen</Button></AlertDialog.Cancel>
            {alternative && <AlertDialog.Action asChild><Button variant="outline" onClick={alternative.onSelect}>{alternative.label}</Button></AlertDialog.Action>}
            <AlertDialog.Action asChild><Button variant={harmless ? "default" : "destructive"} onClick={onConfirm}>{action}</Button></AlertDialog.Action>
          </div>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
