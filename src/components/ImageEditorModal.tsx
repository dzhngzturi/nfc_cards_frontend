import React, { useRef, useState } from "react";
import Cropper, { type Area } from "react-easy-crop";

import { cropImage } from "@/utils/imageCrop";
import { Button } from "@/components/ui/button";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "./ui/dialog";

type Props = {
  file: File;
  imageUrl: string;
  variant?: "avatar" | "cover";
  initialPosition?: number;
  onClose: () => void;
  onSave: (result: { file: File; position: number }) => void | Promise<void>;
};

const ImageEditorModal: React.FC<Props> = ({
  file,
  imageUrl,
  variant = "avatar",
  onClose,
  onSave,
}) => {
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [saving, setSaving] = useState(false);
  const [ready, setReady] = useState(false);
  const savingRef = useRef(false);
  const [error, setError] = useState<string | null>(null);

  const croppedAreaRef = useRef<Area | null>(null);

  const handleSave = async () => {
    if (savingRef.current || !croppedAreaRef.current) return;

    savingRef.current = true;
    setSaving(true);
    setError(null);

    try {
      const croppedFile = await cropImage(
        file,
        croppedAreaRef.current,
        variant,
      );

      await onSave({
        file: croppedFile,
        position: 50,
      });
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Грешка при обработка на снимката.",
      );
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };

  return (
    <Dialog
      open={true}
      onOpenChange={(next) => {
        if (!next && !savingRef.current) onClose();
      }}
    >
      <DialogContent
        className="w-[calc(100%-2rem)] max-w-md max-h-[95dvh] overflow-y-auto rounded-2xl border-zinc-200 bg-white text-zinc-950 [&>button:last-child]:hidden"
        onEscapeKeyDown={(event) => {
          if (savingRef.current) event.preventDefault();
        }}
        onInteractOutside={(event) => {
          event.preventDefault();
        }}
        aria-busy={saving}
      >
        <DialogHeader>
          <DialogTitle>
            {variant === "avatar"
              ? "Редактиране на профилна снимка"
              : "Редактиране на корица"}
          </DialogTitle>

          <DialogDescription className="text-zinc-600">
            Позиционирай снимката според предпочитанията си.
          </DialogDescription>
        </DialogHeader>

        <div
          className="relative h-[260px] w-full overflow-hidden rounded-xl border border-zinc-200 bg-zinc-100"
          style={{ touchAction: "none" }}
        >
          {imageUrl && (
            <Cropper
              image={imageUrl}
              crop={crop}
              zoom={zoom}
              minZoom={1}
              maxZoom={5}
              aspect={variant === "avatar" ? 1 : 21 / 6}
              cropShape={variant === "avatar" ? "round" : "rect"}
              showGrid={false}
              restrictPosition={true}
              zoomWithScroll={true}
              onCropChange={setCrop}
              onZoomChange={setZoom}
              onCropComplete={(_, croppedAreaPixels) => {
                croppedAreaRef.current = croppedAreaPixels;
                setReady(true);
              }}
              mediaProps={{
                onError: () => {
                  croppedAreaRef.current = null;
                  setReady(false);
                  setError("Изображението не може да бъде прочетено.");
                },
              }}
            />
          )}
        </div>

        <p className="text-center text-xs leading-relaxed text-zinc-500">
          Премести снимката във всички посоки. Увеличи или намали с два пръста
          или с колелцето на мишката.
        </p>

        {error && (
          <p role="alert" className="text-center text-xs text-red-600">
            {error}
          </p>
        )}

        <DialogFooter className="gap-2 sm:space-x-0">
          <Button
            type="button"
            variant="outline"
            disabled={saving}
            onClick={() => {
              if (!savingRef.current) onClose();
            }}
            className="border-zinc-200 bg-white text-zinc-900 hover:bg-zinc-100"
          >
            Отказ
          </Button>

          <Button
            type="button"
            disabled={saving || !imageUrl || !ready}
            onClick={handleSave}
            className="bg-zinc-900 text-white hover:bg-zinc-800"
          >
            {saving ? "Запазване..." : "Запази"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default ImageEditorModal;
