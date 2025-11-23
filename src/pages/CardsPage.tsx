import React, { useEffect, useState } from "react";
import api from "../api/client";

type Card = {
  id: number;
  uid: string;
  label: string | null;
  status: "active" | "inactive";
  created_at?: string;
  profile?: {
    full_name: string;
    job_title: string | null;
  };
};

const CardsPage: React.FC = () => {
  const [cards, setCards] = useState<Card[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);

  const [uid, setUid] = useState("");
  const [label, setLabel] = useState("");
  const [error, setError] = useState("");

  const loadCards = () => {
    setLoading(true);
    api
      .get<Card[]>("/cards")
      .then((res) => setCards(res.data))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadCards();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!uid.trim()) {
      setError("UID е задължителен.");
      return;
    }

    setCreating(true);
    try {
      await api.post("/cards", { uid: uid.trim(), label: label.trim() || null });
      setUid("");
      setLabel("");
      loadCards();
    } catch (err: any) {
      setError("Грешка при създаване на картата (дублиран UID?).");
    } finally {
      setCreating(false);
    }
  };

  const copyLink = (uid: string) => {
    const url = `${window.location.origin}/card/${uid}`;
    navigator.clipboard
      .writeText(url)
      .catch(() => alert("Не успях да копирам линка в клипборда."));
  };

  return (
    <div className="min-h-[calc(100vh-80px)] flex justify-center py-10 bg-slate-900">
      <div className="w-full max-w-5xl bg-slate-900 text-slate-100 rounded-3xl shadow-2xl border border-slate-800 px-8 py-7">
        <div className="flex items-center justify-between mb-6 gap-4">
          <div>
            <h2 className="text-xl font-semibold">Your NFC cards</h2>
            <p className="text-xs text-slate-400 mt-1">
              Управлявай свoите NFC / QR карти и публични профилни линкове.
            </p>
          </div>
        </div>

        {/* Create card form */}
        <div className="mb-7 rounded-2xl bg-slate-950/60 border border-slate-800 px-5 py-4">
          <h3 className="text-sm font-medium mb-3">Add new card</h3>
          {error && (
            <div className="mb-3 rounded-lg bg-red-500/90 px-3 py-2 text-xs">
              {error}
            </div>
          )}
          <form
            onSubmit={handleCreate}
            className="flex flex-col gap-3 md:flex-row md:items-end"
          >
            <div className="flex-1">
              <label className="block text-xs font-medium text-slate-400 mb-1">
                Card UID
              </label>
              <input
                className="w-full rounded-lg bg-slate-800 border border-slate-700 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                value={uid}
                onChange={(e) => setUid(e.target.value)}
                placeholder="UID от NFC чипа / QR кода"
              />
            </div>
            <div className="flex-1">
              <label className="block text-xs font-medium text-slate-400 mb-1">
                Label (optional)
              </label>
              <input
                className="w-full rounded-lg bg-slate-800 border border-slate-700 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder="Main NFC card"
              />
            </div>
            <button
              type="submit"
              disabled={creating}
              className="md:w-auto w-full rounded-lg bg-sky-500 text-slate-950 text-sm font-semibold px-4 py-2.5 mt-1 md:mt-0 hover:bg-sky-400 disabled:opacity-60"
            >
              {creating ? "Saving..." : "Add card"}
            </button>
          </form>
        </div>

        {/* Cards list */}
        {loading ? (
          <div className="text-slate-400 text-sm">Loading cards...</div>
        ) : cards.length === 0 ? (
          <div className="text-slate-400 text-sm">
            Все още нямаш карти. Добави първата си NFC карта от формата горе.
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {cards.map((card) => (
              <div
                key={card.id}
                className="rounded-2xl bg-slate-950/70 border border-slate-800 px-4 py-4 flex flex-col justify-between"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-xs text-slate-400">UID</div>
                    <div className="font-mono text-sm text-sky-300">
                      {card.uid}
                    </div>
                    {card.label && (
                      <div className="mt-2 text-sm font-medium">
                        {card.label}
                      </div>
                    )}
                    {card.profile && (
                      <div className="mt-1 text-xs text-slate-400">
                        Linked to:{" "}
                        <span className="text-slate-200">
                          {card.profile.full_name}
                        </span>
                        {card.profile.job_title && (
                          <> · {card.profile.job_title}</>
                        )}
                      </div>
                    )}
                  </div>
                  <div>
                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-medium ${
                        card.status === "active"
                          ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
                          : "bg-slate-700/40 text-slate-300 border border-slate-600"
                      }`}
                    >
                      {card.status === "active" ? "Active" : "Inactive"}
                    </span>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => copyLink(card.uid)}
                    className="text-xs px-3 py-1.5 rounded-lg bg-slate-800 text-slate-100 border border-slate-700 hover:bg-slate-700"
                  >
                    Copy public link
                  </button>
                  {/* място за бъдещ Edit/Delete */}
                  {/* <button className="text-xs text-slate-400 hover:text-red-400">
                    Delete
                  </button> */}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default CardsPage;
