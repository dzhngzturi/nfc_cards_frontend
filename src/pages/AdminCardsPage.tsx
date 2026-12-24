import { getApiErrorMessage, getApiValidationErrorMessage } from "../api/errors";
import { useInitialLoad } from "../hooks/useInitialLoad";
import { AdminPaginationButton } from "../components/admin/AdminListControls";
import { adminActions, hasPermission, useAuth } from "../context/auth";
import SimpleSelect from "../components/SimpleSelect";
// src/pages/AdminCardsPage.tsx
import React, { useCallback, useRef, useState } from "react";
import {
  getAdminCards,
  getCardOwnerOptions,
  type CardOwnerOption,
  createAdminCard,
  updateAdminCard,
  activateAdminCardSubscription,
  type AdminCard,
} from "../api/adminCards";
import { formatDate } from "../utils/formatDate";
import { PLAN_LABELS } from "../utils/subscription";
import SubscriptionBadge from "../components/ui/SubscriptionBadge";
import ConfirmModal from "../components/ui/ConfirmModal";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "../components/ui/dialog";

const AdminCardsPage: React.FC = () => {
  const { user } = useAuth();
  const canEdit = hasPermission(user, ...adminActions.editCards);
  const canCreate = hasPermission(user, ...adminActions.createCards);
  const canSeeOwnerEmail = hasPermission(user, "users.manage");
  const [cards, setCards] = useState<AdminCard[]>([]);
  const [users, setUsers] = useState<CardOwnerOption[]>([]);

  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState<AdminCard | null>(null);
  const [editLabel, setEditLabel] = useState("");
  const [pending, setPending] = useState<{
    card: AdminCard;
    action: "toggle" | "subscription";
  } | null>(null);
  const [actionError, setActionError] = useState("");
  const [error, setError] = useState("");

  // form
  const [newUid, setNewUid] = useState("");
  const [newLabel, setNewLabel] = useState("");
  const [newStatus, setNewStatus] = useState<"active" | "inactive">("active");
  const [newUserId, setNewUserId] = useState<number | "">("");

  // search + pagination
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [total, setTotal] = useState(0);

  // ─────────────────────────────────────
  // helpers
  // ─────────────────────────────────────
  // ─────────────────────────────────────
  // load cards + users
  // ─────────────────────────────────────
  const requestVersion = useRef(0);
  const loadCardsAndUsers = useCallback(async (pageToLoad = 1, searchValue = "", signal?: AbortSignal) => {
    const version = ++requestVersion.current;
    const valid = () => !signal?.aborted && version === requestVersion.current;
    setLoading(true);
    setError("");

    try {
      const cardsData = await getAdminCards(pageToLoad, searchValue);
      if (!valid()) return;
      setCards(Array.isArray(cardsData.data) ? cardsData.data : []);
      setPage(cardsData.current_page ?? 1);
      setLastPage(cardsData.last_page ?? 1);
      setTotal(cardsData.total ?? 0);

      setUsers([]);
      if (canCreate) {
        try {
          const result = await getCardOwnerOptions();
          if (valid()) setUsers(
            canSeeOwnerEmail ? result : result.map(({ id, name }) => ({ id, name })),
          );
        } catch {
          if (valid()) setError("Списъкът с потребители не може да бъде зареден.");
        }
      }
    } catch (err) {
      if (!valid()) return;
      setError(getApiErrorMessage(err, "Грешка при зареждане на картите или потребителите."));
      setCards([]);
    } finally {
      if (valid()) setLoading(false);
    }
  }, [canCreate, canSeeOwnerEmail]);

  const request = useCallback(async (signal: AbortSignal) => {
    await loadCardsAndUsers(page, search, signal);
  }, [loadCardsAndUsers, page, search]);
  useInitialLoad(request);

  // ─────────────────────────────────────
  // create card
  // ─────────────────────────────────────
  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canCreate || creating) return;
    setError("");

    if (!newUid.trim() || !newUserId || !users.some((owner) => owner.id === newUserId)) {
      setError("UID и потребител са задължителни.");
      return;
    }

    setCreating(true);
    try {
      await createAdminCard({
        uid: newUid.trim(),
        label: newLabel.trim() || null,
        status: newStatus,
        user_id: newUserId,
      });

      setNewUid("");
      setNewLabel("");
      setNewStatus("active");
      setNewUserId("");

      // презареждаме текущата страница
      await loadCardsAndUsers(page, search);
    } catch (err) {
      setError(getApiValidationErrorMessage(err, "Грешка при създаване на картата."));
    } finally {
      setCreating(false);
    }
  };

  // ─────────────────────────────────────
  // update / delete
  // ─────────────────────────────────────
  const saveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEdit || !editing || busy) return;
    setBusy(true);
    setActionError("");
    try {
      await updateAdminCard(editing.id, {
        label: editLabel.trim() || null,
      });
      setEditing(null);
      await loadCardsAndUsers(page, search);
    } catch {
      setActionError("Грешка при записване на визитката.");
    } finally {
      setBusy(false);
    }
  };

  const confirmAction = async () => {
    if (!canEdit || !pending || busy) return;
    setBusy(true);
    setError("");
    try {
      const { card, action } = pending;
      if (action === "subscription") {
        await activateAdminCardSubscription(card.id);
      } else {
        await updateAdminCard(card.id, {
          status: card.status === "active" ? "inactive" : "active",
        });
      }
      setPending(null);
      await loadCardsAndUsers(page, search);
    } catch {
      setPending(null);
      setError(
        "Действието не беше изпълнено. Проверете данните и опитайте отново.",
      );
    } finally {
      setBusy(false);
    }
  };

  // ─────────────────────────────────────
  // search (client side + server param)
  // ─────────────────────────────────────
  const filteredCards = cards;

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSearch(searchInput);
    setPage(1);
    if (page === 1 && search === searchInput) void loadCardsAndUsers(1, searchInput);
  };

  // ─────────────────────────────────────
  // render
  // ─────────────────────────────────────
  return (
    <div className="min-h-[calc(100vh-80px)] bg-[#f7f7f5] px-4 py-8 sm:px-6 flex justify-center">
      <div className="w-full max-w-7xl text-zinc-900">
        {/* HEADER */}
        <div className="mb-6 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">
              Управление на визитки
            </h1>
            <p className="text-xs text-zinc-500 mt-1">
              Супер админ панел за управление на всички NFC / QR карти.
            </p>
            <p className="text-[11px] text-zinc-500 mt-1">
              Общо карти: <span className="font-semibold">{total}</span>
            </p>
          </div>

          <form
            onSubmit={handleSearchSubmit}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              placeholder="Търси по UID или наименование..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="rounded-lg bg-white text-zinc-900 border border-zinc-200 px-3 py-2 text-xs md:text-sm focus:outline-none focus:ring-2 focus:ring-zinc-300 focus:border-zinc-800 w-64"
            />
            <button
              type="submit"
              className="px-3 py-2 rounded-lg bg-zinc-900 text-white text-xs md:text-sm font-semibold hover:bg-zinc-800"
            >
              Търси
            </button>
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setSearchInput("");
                setPage(1);
                if (page === 1 && search === "") void loadCardsAndUsers(1, "");
              }}
              className="px-3 py-2 rounded-lg bg-white border border-zinc-200 text-xs md:text-sm hover:bg-zinc-100"
            >
              Изчисти
            </button>
          </form>
        </div>

        {/* ERROR */}
        {error && (
          <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {/* CREATE CARD FORM */}
        {canCreate && (
          <div className="mb-6 rounded-2xl bg-white border border-zinc-200 px-5 py-5 shadow-sm">
            <h2 className="text-sm font-medium mb-3">Добави нова карта</h2>
            <form
              onSubmit={handleCreate}
              className="flex flex-col gap-3 md:flex-row md:items-end"
            >
              <div className="flex-1">
                <label className="block text-xs font-medium text-zinc-500 mb-1">
                  UID (от NFC чипа / QR кода)
                </label>
                <input
                  className="w-full rounded-lg bg-white text-zinc-900 border border-zinc-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-300"
                  value={newUid}
                  onChange={(e) => setNewUid(e.target.value)}
                  placeholder="CARD-123-DEF"
                />
              </div>

              <div className="flex-1">
                <label className="block text-xs font-medium text-zinc-500 mb-1">
                  Наименование (по избор)
                </label>
                <input
                  className="w-full rounded-lg bg-white text-zinc-900 border border-zinc-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-300"
                  value={newLabel}
                  onChange={(e) => setNewLabel(e.target.value)}
                  placeholder="Main NFC card"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-500 mb-1">
                  Статус на карта
                </label>

                <SimpleSelect<"active" | "inactive">
                  aria-label="Статус на карта"
                  value={newStatus}
                  onChange={setNewStatus}
                  options={[
                    { value: "active", label: "Активна" },
                    { value: "inactive", label: "Неактивна" },
                  ]}
                />
              </div>

              <div className="flex-1">
                <label className="block text-xs font-medium text-zinc-500 mb-1">
                  Собственик
                </label>

                <SimpleSelect<number | "">
                  aria-label="Собственик"
                  value={newUserId}
                  onChange={setNewUserId}
                  options={[
                    { value: "", label: "Избери потребител" },
                    ...users.map((u) => ({
                      value: u.id,
                      label: canSeeOwnerEmail && u.email ? `${u.name} (${u.email})` : `${u.name} (#${u.id})`,
                    })),
                  ]}
                />
              </div>

              <button
                type="submit"
                disabled={creating || loading || users.length === 0}
                className="md:w-auto w-full rounded-lg bg-zinc-900 text-white text-sm font-semibold px-4 py-2.5 mt-1 md:mt-0 hover:bg-zinc-800 disabled:opacity-60"
              >
                {creating ? "Записване..." : "Добави карта"}
              </button>
            </form>
          </div>
        )}

        {/* CARDS LIST */}
        {loading ? (
          <div className="text-zinc-500 text-sm">Зареждане на картите...</div>
        ) : filteredCards.length === 0 ? (
          <div className="text-zinc-500 text-sm">
            Няма намерени карти (опитай с друг UID / име).
          </div>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-zinc-200 bg-white shadow-sm">
            <table className="min-w-full text-xs md:text-sm">
              <thead className="bg-zinc-50 border-b border-zinc-200">
                <tr>
                  <th className="px-3 py-2 text-left font-medium text-zinc-500">
                    UID
                  </th>
                  <th className="px-3 py-2 text-left font-medium text-zinc-500">
                    Наименование
                  </th>
                  <th className="px-3 py-2 text-left font-medium text-zinc-500">
                    Собственик
                  </th>
                  <th className="px-3 py-2 text-left font-medium text-zinc-500">
                    Статус на карта
                  </th>
                  <th className="px-3 py-2 text-left font-medium text-zinc-500">
                    Абонамент
                  </th>

                  <th className="px-3 py-2 text-left font-medium text-zinc-500">
                    Валиден до
                  </th>
                  <th className="px-3 py-2 text-left font-medium text-zinc-500">
                    Последно сканиране
                  </th>
                  <th className="px-3 py-2 text-left font-medium text-zinc-500">
                    Създадена
                  </th>
                  <th className="px-3 py-3 text-right font-medium text-zinc-500">
                    Действия
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredCards.map((card) => (
                  <tr
                    key={card.id}
                    className="border-b border-zinc-100 last:border-0 hover:bg-zinc-50"
                  >
                    <td className="px-3 py-2 font-mono text-[11px] md:text-xs text-zinc-900">
                      {card.uid}
                    </td>
                    <td className="px-3 py-2">
                      {card.label || (
                        <span className="text-zinc-500 italic">—</span>
                      )}
                    </td>
                    <td className="px-3 py-2">
                      {card.user ? (
                        <div className="flex flex-col">
                          <span>{card.user.name}</span>
                          <span className="text-[11px] text-zinc-500">
                            {card.user.email}
                          </span>
                        </div>
                      ) : (
                        <span className="text-zinc-500 italic">
                          Без собственик
                        </span>
                      )}
                    </td>

                    {/* STATUS */}
                    <td className="px-3 py-2">
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-medium ${
                          card.status === "active"
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                            : "bg-zinc-100 text-zinc-700 border border-zinc-300"
                        }`}
                      >
                        {card.status === "active" ? "Активна" : "Неактивна"}
                      </span>
                    </td>

                    {/* SUBSCRIPTION */}
                    <td className="px-3 py-2">
                      <SubscriptionBadge
                        status={card.subscription_summary.status}
                      />
                      {card.subscription_summary.plan && (
                        <div className="mt-1 text-xs text-zinc-500">
                          {PLAN_LABELS[card.subscription_summary.plan]}
                        </div>
                      )}
                    </td>

                    {/* SUBSCRIPTION END DATE */}
                    <td className="px-3 py-2 text-xs text-zinc-700">
                      {formatDate(card.subscription_summary.ends_at, true)}
                    </td>

                    <td className="px-3 py-2 text-[11px] text-zinc-700">
                      {formatDate(card.last_scanned_at, true)}
                    </td>
                    <td className="px-3 py-2 text-[11px] text-zinc-700">
                      {formatDate(card.created_at, true)}
                    </td>
                    <td className="px-3 py-2">
                      <div className="flex flex-wrap items-center justify-end gap-2">
                        {canEdit && (
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={busy}
                            onClick={() =>
                              setPending({ card, action: "toggle" })
                            }
                          >
                            {card.status === "active"
                              ? "Деактивирай"
                              : "Активирай карта"}
                          </Button>
                        )}
                        {canEdit && (
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={busy}
                            onClick={() => {
                              setEditing(card);
                              setEditLabel(card.label ?? "");
                              setActionError("");
                            }}
                          >
                            Редактирай
                          </Button>
                        )}
                        {canEdit &&
                          card.status === "active" &&
                          card.profile &&
                          card.subscription_summary.status ===
                            "not_activated" &&
                          !(card.profile.subscriptions ?? []).some(
                            (sub) => sub.plan === "included_year",
                          ) && (
                            <Button
                              size="sm"
                              disabled={busy}
                              onClick={() =>
                                setPending({ card, action: "subscription" })
                              }
                            >
                              Активирай първата година
                            </Button>
                          )}
                        <a
                          className="text-xs underline"
                          href={`/card/${encodeURIComponent(card.uid)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          Виж визитката
                        </a>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* PAGINATION */}
        {lastPage > 1 && (
          <div className="mt-4 flex items-center justify-end gap-2 text-xs text-zinc-700">
            <AdminPaginationButton
              direction="previous"
              page={page}
              lastPage={lastPage}
              setPage={setPage}
              className="px-2 py-1 rounded border border-zinc-200 bg-white disabled:opacity-50"
            >
              ‹ Предишна
            </AdminPaginationButton>
            <span>
              Страница <span className="font-semibold">{page}</span> от{" "}
              <span className="font-semibold">{lastPage}</span>
            </span>
            <AdminPaginationButton
              direction="next"
              page={page}
              lastPage={lastPage}
              setPage={setPage}
              className="px-2 py-1 rounded border border-zinc-200 bg-white disabled:opacity-50"
            >
              Следваща ›
            </AdminPaginationButton>
          </div>
        )}
        <Dialog
          open={canEdit && editing !== null}
          onOpenChange={(open) => {
            if (!open && !busy) setEditing(null);
          }}
        >
          <DialogContent
            className="bg-white text-zinc-900"
            onEscapeKeyDown={(e) => {
              if (busy) e.preventDefault();
            }}
            onInteractOutside={(e) => {
              if (busy) e.preventDefault();
            }}
          >
            <DialogHeader>
              <DialogTitle>Редактиране на визитка</DialogTitle>
              <DialogDescription>
                UID: {editing?.uid} (не може да се променя)
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={saveEdit} className="space-y-4">
              <label htmlFor="edit-card-label" className="text-sm">
                Наименование
              </label>
              <Input
                id="edit-card-label"
                value={editLabel}
                maxLength={190}
                disabled={busy}
                onChange={(e) => setEditLabel(e.target.value)}
              />
              {actionError && (
                <p role="alert" className="text-sm text-red-700">
                  {actionError}
                </p>
              )}
              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  disabled={busy}
                  onClick={() => setEditing(null)}
                >
                  Отказ
                </Button>
                <Button type="submit" disabled={busy}>
                  {busy ? "Записване..." : "Запази"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
        <ConfirmModal
          open={canEdit && pending !== null}
          loading={busy}
          danger={
            pending?.action === "toggle" && pending.card.status === "active"
          }
          title={
            pending?.action === "subscription"
              ? "Активиране на първата година"
              : pending?.card.status === "active"
                ? "Деактивиране на карта"
                : "Активиране на карта"
          }
          description={
            pending?.action === "subscription"
              ? "Включените 12 месеца започват от момента на активиране."
              : pending?.card.status === "active"
                ? "Достъпът чрез тази карта ще бъде спрян. Данните и абонаментът се запазват."
                : "Картата ще бъде активирана. Ако първата година не е предоставяна, тя ще започне сега."
          }
          onClose={() => setPending(null)}
          onConfirm={confirmAction}
        />
      </div>
    </div>
  );
};

export default AdminCardsPage;
