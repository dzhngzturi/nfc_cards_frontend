import type { Client } from "../data/clients";

type Props = { client: Client; index: number };

export default function ClientCard({ client, index }: Props) {
  return (
    <div
      className={`flex h-20 flex-col items-center justify-center rounded-xl border border-neutral-200 bg-white px-2 text-center shadow-sm transition duration-300 sm:h-24 ${index >= 2 ? "hidden sm:flex" : ""} ${index >= 3 ? "sm:hidden lg:flex" : ""}`}
    >
      <span className="text-lg font-black tracking-tight text-neutral-800 sm:text-xl">
        {client.name}
      </span>
      <span className="mt-1 text-[10px] uppercase tracking-widest text-neutral-400">
        {client.subtitle}
      </span>
    </div>
  );
}
