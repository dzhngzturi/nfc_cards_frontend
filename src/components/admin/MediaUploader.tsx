import { resolveAssetUrl } from "@/utils/assetUrl";
import { useRef, useState } from "react";
import { ImagePlus, Loader2, Trash2 } from "lucide-react";
import { getApiValidationErrorMessage } from "../../api/errors";
import { uploadSiteImage } from "../../api/siteContent";

type MediaUploaderProps = {
  value?: string | null;
  onChange: (url: string) => void;
  label?: string;
};

export default function MediaUploader({
  value,
  onChange,
  label = "Снимка",
}: MediaUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  async function handleFile(file?: File) {
    if (!file) return;

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setError("Избери JPG, PNG или WebP изображение.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Снимката трябва да е до 5 MB.");
      return;
    }

    setError("");
    setUploading(true);

    try {
      const url = await uploadSiteImage(file);
      onChange(url);
    } catch (err) {
      console.error(err);
      setError(
        getApiValidationErrorMessage(err, "Грешка при качването на снимката."),
      );
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div className="space-y-3">
      <label className="block text-xs font-semibold text-[#111]">{label}</label>

      {value ? (
        <div className="overflow-hidden rounded-xl border border-[#e9e9e6]">
          <img
            src={resolveAssetUrl(value)}
            alt="Преглед на снимката"
            className="h-40 w-full object-cover"
          />
        </div>
      ) : (
        <div className="flex h-36 flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-[#d8d8d4] bg-[#fafaf9]">
          <ImagePlus size={26} className="text-[#777]" />
          <span className="text-xs text-[#777]">Няма избрана снимка</span>
        </div>
      )}

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={(e) => handleFile(e.target.files?.[0])}
      />

      <div className="flex gap-2">
        <button
          type="button"
          disabled={uploading}
          onClick={() => inputRef.current?.click()}
          className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-[#111] px-3 py-2.5 text-xs font-semibold text-white disabled:opacity-50"
        >
          {uploading ? (
            <Loader2 size={15} className="animate-spin" />
          ) : (
            <ImagePlus size={15} />
          )}
          {uploading ? "Качване..." : value ? "Смени снимката" : "Качи снимка"}
        </button>

        {value && (
          <button
            type="button"
            disabled={uploading}
            onClick={() => onChange("")}
            className="rounded-lg border border-[#e9e9e6] px-3 py-2.5 text-red-600 disabled:opacity-50"
            title="Премахни снимката"
          >
            <Trash2 size={15} />
          </button>
        )}
      </div>

      {error && <p className="text-xs text-red-600">{error}</p>}

      <p className="text-[11px] text-[#888]">
        JPG, PNG или WebP • Максимум 5 MB
      </p>
    </div>
  );
}
