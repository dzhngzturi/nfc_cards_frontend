import { defaultBranding } from "@/config/branding";

type PageLoaderProps = {
  fullscreen?: boolean;
  branding?: typeof defaultBranding;
};

export default function PageLoader({
  fullscreen = true,
  branding = defaultBranding,
}: PageLoaderProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={`flex w-full items-center justify-center bg-[#f7f7f5] ${
        fullscreen ? "fixed inset-0 z-[9999] min-h-dvh" : "min-h-[50vh]"
      }`}
    >
      <div className="flex flex-col items-center gap-4">
        {branding.logoUrl ? (
          <img
            src={branding.logoUrl}
            alt={branding.name}
            className="h-16 w-16 object-contain"
          />
        ) : (
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#111] text-lg font-black text-white">
            {branding.logoText}
          </div>
        )}

        <span className="text-xl font-black tracking-[0.2em] text-[#111]">
          {branding.name}
        </span>

        <div
          aria-hidden="true"
          className="h-[3px] w-32 overflow-hidden rounded-full bg-neutral-200"
        >
          <div className="h-full w-full origin-left animate-pulse rounded-full bg-[#111] motion-reduce:animate-none" />
        </div>

        <span className="text-xs text-neutral-500">{branding.loadingText}</span>
      </div>
    </div>
  );
}
