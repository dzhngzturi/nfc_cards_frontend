import HeroVideo from "./HeroVideo";

/** The previous NFC + phone demo is intentionally retained as a separate section. */
export default function NfcDemoSection({
  content = {},
}: {
  content?: Record<string, unknown>;
}) {
  const val = (key: string, fallback: string) =>
    typeof content[key] === "string" ? (content[key] as string) : fallback;
  return (
    <section
      className="bg-[#f7f7f5] px-5 py-16 sm:py-24"
      aria-labelledby="nfc-demo-title"
    >
      <div className="mx-auto grid max-w-6xl items-center gap-10 lg:grid-cols-2">
        <div>
          <p className="mb-4 text-xs font-bold uppercase tracking-[.25em] text-orange-600">
            {val("eyebrow", "Как работи")}
          </p>
          <h2
            id="nfc-demo-title"
            className="text-3xl font-bold tracking-tight text-neutral-950 sm:text-5xl"
          >
            {val("heading", "Сподели контактите си с едно докосване.")}
          </h2>
          <p className="mt-5 text-base leading-8 text-neutral-600">
            {val(
              "description",
              "Доближи NFC картата до съвместим телефон и покажи дигиталната си визитка — без хартиени карти.",
            )}
          </p>
        </div>
        <HeroVideo />
      </div>
    </section>
  );
}
