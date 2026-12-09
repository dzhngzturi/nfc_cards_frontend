import { Link } from "react-router-dom";
import type { SiteSection } from "../../../api/siteContent";

type HeroSectionProps = {
  content?: SiteSection["content"];
};

export default function HeroSection({ content = {} }: HeroSectionProps) {
  const video =
    typeof content.video_url === "string"
      ? content.video_url
      : "/videos/turitech-banner.mp4";

  const eyebrow =
    typeof content.eyebrow === "string" ? content.eyebrow : "TURITECH NFC";

  const heading =
    typeof content.heading === "string"
      ? content.heading
      : "Визитка от ново поколение.";

  const buttonText =
    typeof content.button_text === "string"
      ? content.button_text
      : "Разгледай визитката";

  const buttonUrl =
    typeof content.button_url === "string" &&
    content.button_url.startsWith("/") &&
    !content.button_url.startsWith("//")
      ? content.button_url
      : "/products/qr-digitalcard";

  return (
    <section
      className="relative isolate h-[100svh] min-h-[520px] w-full overflow-hidden bg-[#101b19] text-white"
      aria-label="TURITECH NFC дигитална визитка"
    >
      <video
        key={video}
        className="absolute inset-0 h-full w-full object-cover object-center"
        autoPlay
        muted
        loop
        playsInline
        preload="metadata"
        aria-hidden="true"
      >
        <source src={video} type="video/mp4" />
      </video>

      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent" />

      <div className="absolute inset-x-0 bottom-0 z-10 mx-auto flex max-w-7xl flex-col items-start gap-3 px-6 pb-10 sm:px-10 sm:pb-14">
        <p className="text-xs font-semibold uppercase tracking-[.25em] text-[#5ee2a0]">
          {eyebrow}
        </p>

        <h1 className="max-w-xl text-3xl font-bold tracking-tight sm:text-5xl">
          {heading}
        </h1>

        <Link
          to={buttonUrl}
          className="mt-3 inline-flex rounded-full border border-white/70 px-7 py-3 text-sm font-semibold transition hover:bg-white hover:text-black"
        >
          {buttonText}
        </Link>
      </div>
    </section>
  );
}
