import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import ClientCard from "./ClientCard";
import { clients, type Client } from "../data/clients";

export default function ClientsSection({
  content = {},
}: {
  content?: Record<string, unknown>;
}) {
  const val = (key: string, fallback: string) =>
    typeof content[key] === "string" ? (content[key] as string) : fallback;

  const entries: Client[] = Array.isArray(content.items)
    ? content.items.filter(
        (x): x is Client =>
          !!x &&
          typeof x === "object" &&
          typeof x.name === "string" &&
          typeof x.subtitle === "string",
      )
    : clients;

  const [index, setIndex] = useState(0);

  const [previousItems, setPreviousItems] = useState(content.items);

  if (previousItems !== content.items) {
    setPreviousItems(content.items);
    setIndex(0);
  }
  const previous = () => {
    if (entries.length)
      setIndex((n) => (n - 1 + entries.length) % entries.length);
  };
  const next = () => {
    if (entries.length) setIndex((n) => (n + 1) % entries.length);
  };

  return (
    <section
      aria-labelledby="showcase-title"
      className="bg-white py-10 md:py-20"
    >
      <div className="mx-auto max-w-7xl px-5 md:px-10">
        <h2
          id="showcase-title"
          className="text-center text-2xl font-bold uppercase tracking-tight text-black md:text-3xl"
        >
          {val("heading", "Нашите клиенти")}
        </h2>
        <p className="mt-2 text-center text-xs text-neutral-500">
          {val(
            "description",
            "Демонстрационни обозначения — предстои добавяне на потвърдени клиентски лога",
          )}
        </p>
        {entries.length > 0 && (
          <div className="mt-8 flex items-center gap-2 md:gap-5">
            <button
              type="button"
              aria-label="Предишни лога"
              onClick={previous}
              className="shrink-0 rounded-full p-2 text-neutral-400 transition hover:bg-neutral-100 hover:text-black"
            >
              <ChevronLeft size={26} />
            </button>
            <div className="grid min-w-0 flex-1 grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6 md:gap-5">
              {Array.from({ length: entries.length }, (_, i) => {
                const client = entries[(index + i) % entries.length];
                return (
                  <ClientCard
                    key={`${client.name}-${i}`}
                    client={client}
                    index={i}
                  />
                );
              })}
            </div>
            <button
              type="button"
              aria-label="Следващи лога"
              onClick={next}
              className="shrink-0 rounded-full p-2 text-neutral-400 transition hover:bg-neutral-100 hover:text-black"
            >
              <ChevronRight size={26} />
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
