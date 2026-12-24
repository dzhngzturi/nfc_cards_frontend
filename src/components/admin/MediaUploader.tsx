import { resolveAssetUrl } from "@/utils/assetUrl";
import { useContext, useEffect, useRef, useState } from "react";
import { ImagePlus, Loader2, Trash2 } from "lucide-react";
import { getOperationErrorMessage } from "../../api/errors";
import { uploadSiteImage } from "../../api/siteContent";
import { validateImageFile } from "@/utils/imageOptimization";
import { SiteEditorError } from "../../features/siteEditor/state";
import { SiteUploadContext } from "../../features/siteEditor/uploadContext";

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
  const scope = useContext(SiteUploadContext);
  const lifecycle = useRef({ mounted: false, running: false });
  useEffect(() => {
    const state = lifecycle.current;
    state.mounted = true;
    return () => {
      state.mounted = false;
    };
  }, []);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  async function handleFile(file?: File) {
    const state = lifecycle.current;
    if (!file || state.running || !state.mounted) return;
    if (scope && !scope.beginUpload()) return;
    state.running = true;

    setError("");
    setUploading(true);

    try {
      validateImageFile(file);

      const url = await uploadSiteImage(file);

      if (state.mounted && (!scope || scope.isMounted())) onChange(url);
    } catch (err) {
      if (state.mounted)
        setError(
          err instanceof SiteEditorError
            ? err.message
            : getOperationErrorMessage(
                err,
                "Грешка при качването на снимката.",
              ),
        );
    } finally {
      state.running = false;
      scope?.finishUpload();
      if (state.mounted) {
        setUploading(false);
        if (inputRef.current) inputRef.current.value = "";
      }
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
        JPG, PNG или WebP • До 25 MB • Автоматична оптимизация
      </p>
    </div>
  );
}
