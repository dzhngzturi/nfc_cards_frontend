import React, { useCallback, useEffect, useMemo, useState } from "react";
import api from "../api/client";
import { useAuth } from "../context/auth";
import {
  ArrowUpRight,
  Check,
  Copy,
  CreditCard,
  ExternalLink,
  Filter,
  Link2,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  X,
} from "lucide-react";

type Card = {
  id: number;
  uid: string;
  label: string | null;
  status: "active" | "inactive";
  created_at?: string;
  profile?: { full_name: string; job_title: string | null };
};

type StatusFilter = "all" | "active" | "inactive";

const CardsPage: React.FC = () => {
  const [cards, setCards] = useState<Card[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [creating, setCreating] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<StatusFilter>("all");
  const [copiedUid, setCopiedUid] = useState<string | null>(null);

  const { isAdmin } = useAuth();

  const [uid, setUid] = useState("");
  const [label, setLabel] = useState("");
  const [status, setStatus] = useState<"active" | "inactive">("active");
  const [newUserId, setNewUserId] = useState("");

  const requestCards = useCallback((signal?: AbortSignal) => {
    return api.get<Card[]>("/cards", { signal }).then((res) => {
      if (!signal?.aborted) setCards(Array.isArray(res.data) ? res.data : []);
    }).catch((err: unknown) => {
      if (signal?.aborted) return;
      console.error("Error loading cards", err);
      setError("Не успяхме да заредим визитките. Опитай отново.");
    }).finally(() => {
      if (!signal?.aborted) setLoading(false);
    });
  }, []);

  const loadCards = async () => {
    setLoading(true);
    setError("");
    await requestCards();
  };

  useEffect(() => {
    const controller = new AbortController();
    void requestCards(controller.signal);
    return () => controller.abort();
  }, [requestCards]);

  const filteredCards = useMemo(() => {
    const term = query.trim().toLocaleLowerCase();
    return cards.filter((card) => {
      if (filter !== "all" && card.status !== filter) return false;
      if (!term) return true;
      return [
        card.uid,
        card.label,
        card.profile?.full_name,
        card.profile?.job_title,
      ].some((value) =>
        String(value ?? "")
          .toLocaleLowerCase()
          .includes(term),
      );
    });
  }, [cards, filter, query]);

  const activeCount = cards.filter((card) => card.status === "active").length;
  const inactiveCount = cards.length - activeCount;

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setNotice("");
    const ownerId = Number(newUserId);
    if (!uid.trim() || !Number.isSafeInteger(ownerId) || ownerId <= 0) {
      setError("Въведи UID и валиден положителен User ID.");
      return;
    }
    setCreating(true);
    try {
      await api.post("/admin/cards", {
        uid: uid.trim(),
        label: label.trim() || null,
        status,
        user_id: ownerId,
      });
      setUid("");
      setLabel("");
      setStatus("active");
      setNewUserId("");
      setShowCreate(false);
      setNotice("Визитката е създадена успешно.");
      await loadCards();
    } catch (err) {
      console.error("Error creating card", err);
      setError(
        "Грешка при създаване на визитката. Провери данните и опитай отново.",
      );
    } finally {
      setCreating(false);
    }
  };

  const publicUrl = (cardUid: string) =>
    `${window.location.origin}/card/${encodeURIComponent(cardUid)}`;

  const copyLink = async (cardUid: string) => {
    const url = publicUrl(cardUid);
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(url);
      } else {
        const el = document.createElement("textarea");
        el.value = url;
        el.style.position = "fixed";
        el.style.left = "-9999px";
        document.body.appendChild(el);
        el.select();
        const copied = document.execCommand("copy");
        document.body.removeChild(el);
        if (!copied) throw new Error("Copy unavailable");
      }
      setCopiedUid(cardUid);
      setNotice("Публичният линк е копиран.");
    } catch {
      setError(`Неуспешно копиране. Линк: ${url}`);
    }
  };

  const inputClass =
    "w-full rounded-xl border border-[#E7E7E5] bg-white px-4 py-3 text-sm text-[#111111] outline-none placeholder:text-slate-600 focus:border-[#111111] focus:ring-2 focus:ring-black/10";

  return (
    <div className="min-h-[calc(100vh-80px)] bg-[#F7F7F5] px-4 py-8 text-[#111111] sm:px-6 lg:py-10">
      <div className="mx-auto max-w-7xl space-y-7">
        <header className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-neutral-200 bg-neutral-100 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-neutral-700">
              <CreditCard size={13} /> NFC Cards
            </div>
            <h1 className="text-3xl font-bold tracking-tight text-[#111111] sm:text-4xl">
              Моите визитки
            </h1>
            <p className="mt-2 max-w-xl text-sm text-slate-600">
              Управлявай своите NFC и QR визитки, публични профили и линкове от
              едно място.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void loadCards()}
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-xl border border-neutral-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:border-neutral-400 hover:bg-neutral-50 disabled:opacity-50"
            >
              <RefreshCw size={16} className={loading ? "animate-spin" : ""} />{" "}
              Обнови
            </button>
            {isAdmin && (
              <button
                type="button"
                onClick={() => setShowCreate((v) => !v)}
                className="inline-flex items-center gap-2 rounded-xl bg-[#111111] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-neutral-800"
              >
                {showCreate ? <X size={17} /> : <Plus size={17} />}
                {showCreate ? "Затвори" : "Нова визитка"}
              </button>
            )}
          </div>
        </header>

        {error && (
          <div
            role="alert"
            className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
          >
            {error}
          </div>
        )}
        {notice && (
          <div
            role="status"
            className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
          >
            <Check size={16} />
            {notice}
            <button
              type="button"
              onClick={() => setNotice("")}
              className="ml-auto"
              aria-label="Затвори съобщението"
            >
              <X size={16} />
            </button>
          </div>
        )}

        <section className="grid gap-3 sm:grid-cols-3">
          {[
            {
              title: "Общо визитки",
              value: cards.length,
              icon: CreditCard,
              tone: "text-neutral-700 bg-cyan-400/10",
            },
            {
              title: "Активни",
              value: activeCount,
              icon: ShieldCheck,
              tone: "text-emerald-700 bg-emerald-50",
            },
            {
              title: "Неактивни",
              value: inactiveCount,
              icon: Filter,
              tone: "text-amber-700 bg-amber-50",
            },
          ].map(({ title, value, icon: Icon, tone }) => (
            <div
              key={title}
              className="rounded-2xl border border-[#E7E7E5] bg-white p-5 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <span className="text-sm text-slate-600">{title}</span>
                <span className={`rounded-xl p-2.5 ${tone}`}>
                  <Icon size={19} />
                </span>
              </div>
              <div className="mt-3 text-3xl font-bold tabular-nums text-[#111111]">
                {loading && cards.length === 0 ? "—" : value}
              </div>
            </div>
          ))}
        </section>

        {isAdmin && showCreate && (
          <form
            onSubmit={handleCreate}
            className="rounded-2xl border border-neutral-200 bg-white p-5 sm:p-6"
          >
            <div className="mb-5">
              <h2 className="text-lg font-semibold text-[#111111]">
                Създай NFC визитка
              </h2>
              <p className="mt-1 text-xs text-slate-600">
                Въведи UID и ID на потребителя, на когото ще принадлежи картата.
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <label className="block">
                <span className="mb-2 block text-xs font-medium text-slate-700">
                  UID *
                </span>
                <input
                  required
                  className={inputClass}
                  value={uid}
                  onChange={(e) => setUid(e.target.value)}
                  placeholder="CARD-001"
                />
              </label>
              <label className="block">
                <span className="mb-2 block text-xs font-medium text-slate-700">
                  Име на картата
                </span>
                <input
                  className={inputClass}
                  value={label}
                  onChange={(e) => setLabel(e.target.value)}
                  placeholder="Основна визитка"
                />
              </label>
              <label className="block">
                <span className="mb-2 block text-xs font-medium text-slate-700">
                  Статус
                </span>
                <select
                  className={inputClass}
                  value={status}
                  onChange={(e) =>
                    setStatus(e.target.value as "active" | "inactive")
                  }
                >
                  <option value="active">Активна</option>
                  <option value="inactive">Неактивна</option>
                </select>
              </label>
              <label className="block">
                <span className="mb-2 block text-xs font-medium text-slate-700">
                  User ID *
                </span>
                <input
                  required
                  type="number"
                  min="1"
                  step="1"
                  className={inputClass}
                  value={newUserId}
                  onChange={(e) => setNewUserId(e.target.value)}
                  placeholder="Напр. 12"
                />
              </label>
            </div>
            <div className="mt-5 flex justify-end">
              <button
                type="submit"
                disabled={creating}
                className="inline-flex items-center gap-2 rounded-xl bg-[#111111] px-5 py-3 text-sm font-bold text-white hover:bg-neutral-800 disabled:opacity-60"
              >
                {creating ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : (
                  <Plus size={16} />
                )}
                {creating ? "Създаване..." : "Създай визитка"}
              </button>
            </div>
          </form>
        )}

        <section className="rounded-2xl border border-[#E7E7E5] bg-white p-4 sm:p-6">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <h2 className="text-lg font-semibold text-[#111111]">
                Всички визитки
              </h2>
              <p className="mt-1 text-xs text-slate-600">
                {filteredCards.length} от {cards.length} визитки
              </p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <label className="relative block sm:w-72">
                <Search
                  size={17}
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500"
                />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Търси име, UID, профил..."
                  aria-label="Търси визитки"
                  className={`${inputClass} pl-10`}
                />
              </label>
              <select
                value={filter}
                onChange={(e) => setFilter(e.target.value as StatusFilter)}
                aria-label="Филтър по статус"
                className={`${inputClass} sm:w-44`}
              >
                <option value="all">Всички статуси</option>
                <option value="active">Активни</option>
                <option value="inactive">Неактивни</option>
              </select>
            </div>
          </div>

          {loading ? (
            <div className="flex items-center justify-center gap-3 py-20 text-sm text-slate-600">
              <Loader2 size={20} className="animate-spin" /> Зареждане на
              визитките...
            </div>
          ) : filteredCards.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <div className="rounded-2xl bg-neutral-100 p-4 text-slate-600">
                <CreditCard size={28} />
              </div>
              <h3 className="mt-4 font-semibold text-[#111111]">
                {cards.length === 0
                  ? "Все още няма визитки"
                  : "Няма намерени визитки"}
              </h3>
              <p className="mt-2 max-w-sm text-sm text-slate-600">
                {cards.length === 0
                  ? "Когато бъдат добавени карти, ще се появят тук."
                  : "Опитай с друго търсене или промени филтъра."}
              </p>
              {cards.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    setFilter("all");
                  }}
                  className="mt-4 text-sm font-semibold text-neutral-700 hover:text-neutral-900"
                >
                  Изчисти филтрите
                </button>
              )}
            </div>
          ) : (
            <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {filteredCards.map((card) => (
                <article
                  key={card.id}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-neutral-200 bg-white transition hover:-translate-y-0.5 hover:border-neutral-400 hover:shadow-lg hover:shadow-black/5"
                >
                  <div className="relative h-28 overflow-hidden bg-gradient-to-br from-[#181818] via-[#303030] to-[#555555] p-5">
                    <div className="absolute -right-6 -top-12 h-40 w-40 rounded-full border border-white/10" />
                    <div className="absolute -right-1 top-0 h-28 w-28 rounded-full border border-white/10" />
                    <div className="relative flex items-start justify-between gap-2">
                      <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-white backdrop-blur">
                        <CreditCard size={23} />
                      </div>
                      <span
                        className={`rounded-full border px-3 py-1 text-[11px] font-semibold ${card.status === "active" ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-neutral-300 bg-neutral-100 text-slate-700"}`}
                      >
                        {card.status === "active" ? "● Активна" : "○ Неактивна"}
                      </span>
                    </div>
                  </div>
                  <div className="flex flex-1 flex-col p-5">
                    <h3
                      className="truncate text-lg font-semibold text-[#111111]"
                      title={card.label || "NFC визитка"}
                    >
                      {card.label || "NFC визитка"}
                    </h3>
                    <p
                      className="mt-1 truncate font-mono text-xs text-neutral-700/90"
                      title={card.uid}
                    >
                      {card.uid}
                    </p>
                    <div className="mt-5 min-h-[52px] border-t border-neutral-200 pt-4">
                      <p className="text-[11px] uppercase tracking-wide text-slate-500">
                        Свързан профил
                      </p>
                      <p className="mt-1 truncate text-sm text-slate-700">
                        {card.profile?.full_name || "Няма данни за профил"}
                      </p>
                      {card.profile?.job_title && (
                        <p className="mt-0.5 truncate text-xs text-slate-600">
                          {card.profile.job_title}
                        </p>
                      )}
                    </div>
                    <div className="mt-auto grid grid-cols-2 gap-2 pt-5">
                      <a
                        href={publicUrl(card.uid)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#111111] px-3 py-2.5 text-xs font-bold text-white transition hover:bg-neutral-800"
                      >
                        <ExternalLink size={15} /> Отвори{" "}
                        <ArrowUpRight size={13} />
                      </a>
                      <button
                        type="button"
                        onClick={() => void copyLink(card.uid)}
                        className="inline-flex items-center justify-center gap-2 rounded-xl border border-neutral-200 bg-neutral-50 px-3 py-2.5 text-xs font-semibold text-[#111111] transition hover:bg-neutral-100"
                      >
                        {copiedUid === card.uid ? (
                          <Check size={15} />
                        ) : (
                          <Copy size={15} />
                        )}
                        {copiedUid === card.uid ? "Копирано" : "Копирай линк"}
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
        <p className="flex items-center justify-center gap-2 pb-2 text-center text-xs text-slate-500">
          <Link2 size={13} /> Публичните визитки се отварят чрез NFC или QR код.
        </p>
      </div>
    </div>
  );
};

export default CardsPage;
