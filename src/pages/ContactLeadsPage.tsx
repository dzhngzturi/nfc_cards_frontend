import { AdminPaginationButton } from "../components/admin/AdminListControls";
import React, { useCallback, useEffect, useRef, useState } from "react";
import api from "../api/client";
import {
  Inbox,
  Search,
  RefreshCw,
  Phone,
  Mail,
  CreditCard,
  CalendarDays,
  MessageSquare,
  ChevronLeft,
  ChevronRight,
  X,
  Download,
  MessageCircle,
  Trash2,
  ExternalLink,
} from "lucide-react";
import { FaViber } from "react-icons/fa";

type ContactLead = {
  id: number;
  name: string;
  phone: string;
  email: string | null;
  message: string | null;
  source: string | null;
  created_at: string;
  card: { id: number; uid: string; label: string | null } | null;
};

type LeadsResponse = {
  data: ContactLead[];
  current_page: number;
  last_page: number;
  total: number;
  per_page: number;
};

const formatDate = (date: string) =>
  new Date(date).toLocaleString("bg-BG", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

const escapeVCard = (value: string) =>
  value
    .replace(/\\/g, "\\\\")
    .replace(/\r?\n/g, "\\n")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,");

const saveLeadContact = (lead: ContactLead) => {
  const fullName = lead.name.trim();
  const parts = fullName.split(/\s+/);
  const lastName = parts.length > 1 ? parts.pop() || "" : "";
  const firstName = parts.join(" ") || fullName;
  const lines = [
    "BEGIN:VCARD",
    "VERSION:3.0",
    `N:${escapeVCard(lastName)};${escapeVCard(firstName)};;;`,
    `FN:${escapeVCard(fullName)}`,
    `TEL;TYPE=CELL:${escapeVCard(lead.phone)}`,
    lead.email ? `EMAIL;TYPE=INTERNET:${escapeVCard(lead.email)}` : "",
    lead.message ? `NOTE:${escapeVCard(lead.message)}` : "",
    "END:VCARD",
  ].filter(Boolean);
  const blob = new Blob([lines.join("\r\n") + "\r\n"], {
    type: "text/vcard;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `contact-${lead.id}.vcf`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
};

// Номера без международен код, започващи с 0, се приемат за български.
const internationalPhone = (phone: string) => {
  const digits = phone.replace(/\D/g, "");
  if (!digits) return "";
  if (phone.trim().startsWith("+")) return `+${digits}`;
  if (digits.startsWith("00")) return `+${digits.slice(2)}`;
  if (digits.startsWith("0")) return `+359${digits.slice(1)}`;
  return `+${digits}`;
};

const ContactLeadsPage: React.FC = () => {
  const [leads, setLeads] = useState<ContactLead[]>([]);
  const [settledKey, setSettledKey] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [selected, setSelected] = useState<ContactLead | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ContactLead | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const requestId = useRef(0);
  const requestKey = JSON.stringify([page, debouncedSearch, refreshKey]);
  const loading = settledKey !== requestKey;

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const next = search.trim();
      if (next !== debouncedSearch) {
        setPage(1);
        setDebouncedSearch(next);
      }
    }, 350);
    return () => window.clearTimeout(timer);
  }, [search, debouncedSearch]);

  const fetchLeads = useCallback(() => {
    const id = ++requestId.current;
    return api.get<LeadsResponse>("/dashboard/leads", {
        params: {
          page,
          ...(debouncedSearch ? { search: debouncedSearch } : {}),
        },
      }).then((response) => {
      if (id !== requestId.current) return;
      setError("");
      const result = response.data;
      const maxPage = Math.max(1, result.last_page ?? 1);
      if (page > maxPage) {
        setPage(maxPage);
        return;
      }
      setLeads(result.data ?? []);
      setPage(result.current_page ?? page);
      setLastPage(maxPage);
      setTotal(result.total ?? 0);
    }).catch(() => {
      if (id !== requestId.current) return;
      setLeads([]);
      setTotal(0);
      setError("Неуспешно зареждане на получените контакти.");
    }).finally(() => {
      if (id === requestId.current) setSettledKey(requestKey);
    });
  }, [page, debouncedSearch, requestKey]);

  useEffect(() => {
    void fetchLeads();
    return () => {
      requestId.current += 1;
    };
  }, [fetchLeads, refreshKey]);

  const confirmDelete = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    setDeleteError("");
    try {
      await api.delete(`/dashboard/leads/${deleteTarget.id}`);
      if (selected?.id === deleteTarget.id) setSelected(null);
      setDeleteTarget(null);
      setRefreshKey((n) => n + 1);
    } catch {
      setDeleteError("Контактът не беше изтрит. Опитай отново.");
    } finally {
      setDeleting(false);
    }
  };

  const openDelete = (lead: ContactLead) => {
    setDeleteError("");
    setDeleteTarget(lead);
  };

  const contactActions = (lead: ContactLead) => {
    const number = internationalPhone(lead.phone);
    return (
      <div className="grid grid-cols-1 gap-2 border-t border-[#eeeeeb] pt-5 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => saveLeadContact(lead)}
          className="flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#111111] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#333333]"
        >
          <Download size={17} /> Запази контакт
        </button>
        {number && (
          <a
            href={`https://wa.me/${number.slice(1)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[#dce8de] bg-[#f3f9f3] px-4 py-3 text-sm font-semibold text-[#28633d] transition hover:bg-[#e8f4e9]"
          >
            <MessageCircle size={18} /> WhatsApp <ExternalLink size={13} />
          </a>
        )}
        {number && (
          <a
            href={`viber://chat?number=${encodeURIComponent(number)}`}
            className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[#e7e0ff] bg-[#f6f3ff] px-4 py-3 text-sm font-semibold text-[#7360b9] transition hover:bg-[#eee9ff]"
          >
            <FaViber size={18} /> Viber
          </a>
        )}
        <button
          type="button"
          onClick={() => openDelete(lead)}
          className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700 transition hover:bg-red-100"
        >
          <Trash2 size={17} /> Изтрий контакт
        </button>
      </div>
    );
  };

  return (
    <div className="space-y-6 text-[#111111]">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#888888]">
            NFC Cards / Workspace
          </p>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight sm:text-3xl">
            Получени контакти
          </h1>
          <p className="mt-2 text-sm text-[#777777]">
            Контакти, изпратени чрез вашите дигитални визитки.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setRefreshKey((n) => n + 1)}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-xl border border-[#e5e5e2] bg-white px-4 py-2.5 text-sm font-semibold transition hover:bg-[#f3f3f1] disabled:opacity-50"
        >
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} />{" "}
          Обнови
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-[#e9e9e6] bg-white p-5">
          <div className="flex items-center justify-between">
            <span className="text-sm text-[#777777]">
              {debouncedSearch ? "Намерени контакти" : "Всички контакти"}
            </span>
            <Inbox size={19} className="text-[#888888]" />
          </div>
          <div className="mt-3 text-3xl font-extrabold">{total}</div>
        </div>
        <div className="rounded-2xl border border-[#e9e9e6] bg-white p-5">
          <div className="flex items-center justify-between">
            <span className="text-sm text-[#777777]">
              Контакти на тази страница
            </span>
            <CreditCard size={19} className="text-[#888888]" />
          </div>
          <div className="mt-3 text-3xl font-extrabold">{leads.length}</div>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-[#e9e9e6] bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#eeeeeb] p-4 sm:p-5">
          <h2 className="text-base font-bold">Списък с контакти</h2>
          <div className="relative w-full sm:w-[310px]">
            <Search
              size={17}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[#999999]"
            />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Търси сред всички контакти..."
              className="w-full rounded-xl border border-[#e5e5e2] bg-[#fafaf9] py-2.5 pl-10 pr-9 text-sm outline-none focus:border-[#aaaaaa]"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                aria-label="Изчисти търсенето"
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-[#777777] hover:bg-[#eeeeeb]"
              >
                <X size={16} />
              </button>
            )}
          </div>
        </div>

        {!loading && error && (
          <div className="m-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}
        {loading ? (
          <div className="py-16 text-center text-sm text-[#888888]">
            Зареждане на контактите...
          </div>
        ) : leads.length === 0 ? (
          <div className="flex flex-col items-center px-6 py-16 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#f3f3f1]">
              <Inbox size={25} className="text-[#777777]" />
            </div>
            <h3 className="mt-4 font-bold">
              {debouncedSearch
                ? "Няма намерени резултати"
                : "Все още няма контакти"}
            </h3>
            <p className="mt-2 max-w-sm text-sm text-[#888888]">
              {debouncedSearch
                ? "Опитайте с друго име, телефон, имейл или визитка."
                : "Когато някой изпрати контакт чрез вашата NFC визитка, той ще се появи тук."}
            </p>
          </div>
        ) : (
          <>
            <div className="divide-y divide-[#eeeeeb] md:hidden">
              {leads.map((lead) => (
                <div key={lead.id} className="space-y-3 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="break-words font-bold">{lead.name}</p>
                      <p className="mt-1 break-all text-xs text-[#888888]">
                        {lead.email || "Без имейл"}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-lg bg-[#f3f3f1] px-2 py-1 text-[11px] text-[#666666]">
                      #{lead.id}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <Phone size={15} className="text-[#888888]" />
                    <a href={`tel:${lead.phone}`} className="hover:underline">
                      {lead.phone}
                    </a>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-[#777777]">
                    <CreditCard size={15} />
                    <span className="break-all">
                      {lead.card?.label || lead.card?.uid || "—"}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-[#888888]">
                    <CalendarDays size={15} />
                    {formatDate(lead.created_at)}
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelected(lead)}
                    className="w-full rounded-xl border border-[#e5e5e2] bg-[#fafaf9] px-4 py-2.5 text-sm font-semibold hover:bg-[#f3f3f1]"
                  >
                    Преглед
                  </button>
                </div>
              ))}
            </div>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead className="bg-[#fafaf9] text-xs text-[#777777]">
                  <tr>
                    <th className="px-5 py-4 font-semibold">Контакт</th>
                    <th className="px-5 py-4 font-semibold">Телефон</th>
                    <th className="px-5 py-4 font-semibold">Визитка</th>
                    <th className="px-5 py-4 font-semibold">Дата</th>
                    <th className="px-5 py-4 font-semibold">Действие</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#eeeeeb]">
                  {leads.map((lead) => (
                    <tr key={lead.id} className="hover:bg-[#fafaf9]">
                      <td className="px-5 py-4">
                        <div className="font-semibold">{lead.name}</div>
                        <div className="mt-1 text-xs text-[#888888]">
                          {lead.email || "Без имейл"}
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <a
                          href={`tel:${lead.phone}`}
                          className="hover:underline"
                        >
                          {lead.phone}
                        </a>
                      </td>
                      <td className="px-5 py-4">
                        <span className="rounded-lg bg-[#f3f3f1] px-2.5 py-1.5 text-xs font-medium">
                          {lead.card?.label || lead.card?.uid || "—"}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-[#777777]">
                        {formatDate(lead.created_at)}
                      </td>
                      <td className="px-5 py-4">
                        <button
                          type="button"
                          onClick={() => setSelected(lead)}
                          className="rounded-lg border border-[#e5e5e2] px-3 py-2 text-xs font-semibold hover:bg-[#f3f3f1]"
                        >
                          Преглед
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
        <div className="flex items-center justify-between gap-3 border-t border-[#eeeeeb] px-4 py-4 sm:px-5">
          <span className="text-xs text-[#888888]">
            Страница {page} от {lastPage}
          </span>
          <div className="flex gap-2">
            <AdminPaginationButton
              direction="previous"
              page={page}
              lastPage={lastPage}
              setPage={setPage}
              busy={loading}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#e5e5e2] disabled:opacity-40"
            >
              <ChevronLeft size={17} />
            </AdminPaginationButton>
            <AdminPaginationButton
              direction="next"
              page={page}
              lastPage={lastPage}
              setPage={setPage}
              busy={loading}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#e5e5e2] disabled:opacity-40"
            >
              <ChevronRight size={17} />
            </AdminPaginationButton>
          </div>
        </div>
      </div>

      {selected && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4"
          onClick={() => setSelected(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Детайли за контакта"
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="break-words text-xl font-extrabold">
                  {selected.name}
                </h2>
                <p className="mt-1 text-xs text-[#888888]">
                  Получен контакт #{selected.id}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label="Затвори"
                className="rounded-lg p-2 hover:bg-[#f3f3f1]"
              >
                <X size={20} />
              </button>
            </div>
            <div className="mt-6 space-y-4">
              <div className="flex items-center gap-3">
                <Phone size={18} className="shrink-0 text-[#777777]" />
                <a href={`tel:${selected.phone}`} className="hover:underline">
                  {selected.phone}
                </a>
              </div>
              {selected.email && (
                <div className="flex items-center gap-3">
                  <Mail size={18} className="shrink-0 text-[#777777]" />
                  <a
                    href={`mailto:${selected.email}`}
                    className="break-all hover:underline"
                  >
                    {selected.email}
                  </a>
                </div>
              )}
              <div className="flex items-center gap-3">
                <CreditCard size={18} className="shrink-0 text-[#777777]" />
                <span className="break-all">
                  {selected.card?.label || selected.card?.uid || "—"}
                </span>
              </div>
              <div className="flex items-center gap-3">
                <CalendarDays size={18} className="shrink-0 text-[#777777]" />
                <span>{formatDate(selected.created_at)}</span>
              </div>
              {selected.message && (
                <div className="rounded-xl bg-[#f7f7f5] p-4">
                  <div className="mb-2 flex items-center gap-2 text-xs font-bold text-[#777777]">
                    <MessageSquare size={16} />
                    Съобщение
                  </div>
                  <p className="whitespace-pre-wrap break-words text-sm leading-6">
                    {selected.message}
                  </p>
                </div>
              )}
              {contactActions(selected)}
            </div>
          </div>
        </div>
      )}

      {deleteTarget && (
        <div
          className="fixed inset-0 z-[110] flex items-center justify-center bg-black/60 p-4"
          onClick={() => {
            if (!deleting) setDeleteTarget(null);
          }}
        >
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="delete-lead-title"
            aria-describedby="delete-lead-description"
            className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-red-50 text-red-600">
              <Trash2 size={22} />
            </div>
            <h2 id="delete-lead-title" className="text-lg font-extrabold">
              Изтриване на контакт
            </h2>
            <p
              id="delete-lead-description"
              className="mt-2 text-sm leading-6 text-[#777777]"
            >
              Сигурни ли сте, че искате да изтриете контакта{" "}
              <strong className="text-[#111111]">{deleteTarget.name}</strong>?
              Действието е необратимо.
            </p>
            {deleteError && (
              <p className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">
                {deleteError}
              </p>
            )}
            <div className="mt-6 flex gap-3">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
                className="flex-1 rounded-xl border border-[#e5e5e2] px-4 py-3 text-sm font-semibold disabled:opacity-50"
              >
                Отказ
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={() => void confirmDelete()}
                className="flex-1 rounded-xl bg-red-600 px-4 py-3 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50"
              >
                {deleting ? "Изтриване..." : "Изтрий"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ContactLeadsPage;
