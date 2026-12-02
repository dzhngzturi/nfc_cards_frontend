import { Button } from "./button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "./dialog";

type Props = {
  open: boolean;
  title?: string;
  description?: string;
  confirmText?: string;
  cancelText?: string;
  danger?: boolean;
  loading?: boolean;
  onClose: () => void;
  onConfirm: () => void;
};

export default function ConfirmModal({
  open,
  title = "Потвърждение",
  description = "Сигурни ли сте, че искате да продължите?",
  confirmText = "Потвърди",
  cancelText = "Отказ",
  danger = false,
  loading = false,
  onClose,
  onConfirm,
}: Props) {
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next && !loading) onClose();
      }}
    >
      <DialogContent
        className="w-[calc(100%-2rem)] max-w-md rounded-2xl border-zinc-200 bg-white text-zinc-950 [&>button:last-child]:hidden"
        onEscapeKeyDown={(event) => {
          if (loading) event.preventDefault();
        }}
        onInteractOutside={(event) => {
          if (loading) event.preventDefault();
        }}
        aria-busy={loading}
      >
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription className="text-zinc-600">
            {description}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="gap-2 sm:space-x-0">
          <Button
            type="button"
            variant="outline"
            disabled={loading}
            onClick={onClose}
            className="border-zinc-200 bg-white text-zinc-900 hover:bg-zinc-100"
          >
            {cancelText}
          </Button>
          <Button
            type="button"
            disabled={loading}
            onClick={onConfirm}
            className={
              danger
                ? "bg-red-600 text-white hover:bg-red-700"
                : "bg-zinc-900 text-white hover:bg-zinc-800"
            }
          >
            {loading ? "Обработка..." : confirmText}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
