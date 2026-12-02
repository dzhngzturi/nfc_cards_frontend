// src/components/ImageEditorModal.tsx
import React, { useEffect, useRef, useState } from "react";

type Props = {
  file: File;
  variant?: "avatar" | "cover"; // avatar = кръг, cover = банер
  initialPosition?: number; // 0–100 (% по височина)
  onClose: () => void;
  onSave: (result: { file: File; position: number }) => void;
};

const clamp = (val: number, min: number, max: number) =>
  Math.min(max, Math.max(min, val));

const ImageEditorModal: React.FC<Props> = ({
  file,
  variant = "avatar",
  initialPosition = 50, // по средата
  onClose,
  onSave,
}) => {
  const previewRef = useRef<HTMLDivElement | null>(null);
  const [position, setPosition] = useState(initialPosition); // 0–100 %

  const maskRef = useRef<HTMLDivElement | null>(null);
  const drag = useRef({
    active: false,
    startY: 0,
    startPos: 50,
    maskHeight: 1,
  });

  useEffect(() => {
    const url = URL.createObjectURL(file);
    const preview = previewRef.current;

    if (preview) {
      preview.style.backgroundImage = `url("${url}")`;
    }

    return () => {
      if (preview) {
        preview.style.backgroundImage = "";
      }

      URL.revokeObjectURL(url);
    };
  }, [file]);

  const startDrag = (e: React.MouseEvent | React.TouchEvent) => {
    if (e.cancelable) {
      e.preventDefault();
    }

    drag.current.active = true;

    const clientY = "touches" in e ? e.touches[0].clientY : e.clientY;
    drag.current.startY = clientY;
    drag.current.startPos = position;
    drag.current.maskHeight =
      maskRef.current?.getBoundingClientRect().height || 1;
  };

  const duringDrag = (e: React.MouseEvent | React.TouchEvent) => {
    if (!drag.current.active) return;

    const clientY = "touches" in e ? e.touches[0].clientY : e.clientY;
    const delta = clientY - drag.current.startY; // px
    const deltaPercent = (delta / drag.current.maskHeight) * 100;

    const next = clamp(drag.current.startPos + deltaPercent, 0, 100);
    setPosition(next);
  };

  const endDrag = () => {
    drag.current.active = false;
  };

  const handleSave = () => {
    onSave({ file, position });
  };

  const maskClass =
    variant === "avatar" ? "w-32 h-32 rounded-full" : "w-full h-48 rounded-xl";

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/60">
      <div className="bg-slate-900 text-slate-50 rounded-2xl shadow-2xl w-full max-w-md mx-4 p-6 relative">
        {/* Close */}
        <button
          onClick={onClose}
          className="absolute top-3 right-3 text-slate-400 hover:text-white"
        >
          ✕
        </button>

        <h2 className="text-sm font-semibold mb-4">
          Премести снимката с мишка / пръст
        </h2>

        {/* MASK + BACKGROUND IMAGE */}
        <div
          ref={maskRef}
          className={`${maskClass} overflow-hidden bg-slate-800 border border-slate-700 mx-auto`}
          style={{ touchAction: "none" }}
          onMouseDown={startDrag}
          onMouseMove={duringDrag}
          onMouseUp={endDrag}
          onMouseLeave={endDrag}
          onTouchStart={startDrag}
          onTouchMove={duringDrag}
          onTouchEnd={endDrag}
        >
          <div
            ref={previewRef}
            className="w-full h-full"
            style={{
              backgroundSize: "cover",
              backgroundRepeat: "no-repeat",
              backgroundPosition: `100% ${position}%`,
            }}
          />
        </div>

        <p className="text-[11px] text-slate-400 text-center mt-3">
          Плъзни снимката нагоре/надолу, за да я позиционираш. Няма да има
          празно място около кръга.
        </p>

        <div className="flex justify-end gap-3 mt-4">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-slate-600 bg-slate-800 text-xs hover:bg-slate-700"
          >
            Cancel
          </button>

          <button
            onClick={handleSave}
            className="px-5 py-2 rounded-lg bg-sky-500 text-xs font-semibold hover:bg-sky-400"
          >
            Save
          </button>
        </div>
      </div>
    </div>
  );
};

export default ImageEditorModal;
