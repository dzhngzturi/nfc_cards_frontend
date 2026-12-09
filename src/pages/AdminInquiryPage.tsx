import { useInitialLoad } from "../hooks/useInitialLoad";
// src/pages/admin/AdminInquiryPage.tsx
import React from "react";
import { formatDateTime } from "../utils/formatDate";
import { getApiErrorMessage } from "../api/errors";
import ConfirmModal from "../components/ui/ConfirmModal";
import { Link, useParams, useNavigate } from "react-router-dom";
import {
  fetchAdminInquiry,
  updateAdminInquiryStatus,
  deleteAdminInquiry,
  type AdminInquiry,
  type InquiryStatus,
} from "../api/adminInquiries";

function cn(...xs: Array<string | false | null | undefined>) {
  return xs.filter(Boolean).join(" ");
}

const AdminInquiryPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [settledKey, setSettledKey] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);
  const [data, setData] = React.useState<AdminInquiry | null>(null);
  const [err, setErr] = React.useState<string | null>(null);

  // ✅ modal state
  const [confirmOpen, setConfirmOpen] = React.useState(false);
  const [deleting, setDeleting] = React.useState(false);

  const inquiryId = Number(id);

  const requestKey = String(inquiryId);
  const valid = Number.isSafeInteger(inquiryId) && inquiryId > 0;
  const loading = valid && settledKey !== requestKey;
  const request = React.useCallback(async (signal: AbortSignal) => {
    if (!valid) return;
    try {
      const res = await fetchAdminInquiry(inquiryId);
      if (signal.aborted) return;
      setErr(null);
      setData(res.inquiry);
    } catch (e: unknown) {
      if (signal.aborted) return;
      setErr(getApiErrorMessage(e, "Неуспешно зареждане на запитването."));
    } finally {
      if (!signal.aborted) setSettledKey(requestKey);
    }
  }, [inquiryId, requestKey, valid]);

  useInitialLoad(request);

  const setStatus = async (status: InquiryStatus) => {
    if (!data) return;
    setSaving(true);
    setErr(null);
    try {
      const res = await updateAdminInquiryStatus(data.id, status);
      setData((prev) =>
        prev
          ? {
              ...prev,
              status: res.inquiry.status,
              updated_at: res.inquiry.updated_at,
            }
          : prev,
      );
    } catch (e: unknown) {
      setErr(getApiErrorMessage(e, "Неуспешна промяна на статуса."));
    } finally {
      setSaving(false);
    }
  };

  const onDelete = async () => {
    if (!data) return;

    setDeleting(true);
    setErr(null);
    try {
      await deleteAdminInquiry(data.id);
      navigate("/dashboard/admin/inquiries");
    } catch (e: unknown) {
      setErr(getApiErrorMessage(e, "Неуспешно изтриване на запитването."));
    } finally {
      setDeleting(false);
      setConfirmOpen(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-2 py-6 text-zinc-950 sm:px-4 sm:py-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link
            to="/dashboard/admin/inquiries"
            className="
              inline-flex items-center gap-2 text-sm text-zinc-500
              rounded-xl px-3 py-2 -ml-3
              transition-all duration-200
              hover:text-zinc-950 hover:bg-zinc-100
            "
          >
            ← Към запитванията
          </Link>

          <h1 className="mt-3 text-2xl font-bold tracking-tight">
            Запитване #{id}
          </h1>
          <div className="mt-1 text-[12px] text-zinc-500">
            Създадено:{" "}
            <span className="text-zinc-800">
              {formatDateTime(data?.created_at)}
            </span>
          </div>
        </div>

        {!loading && data && (
          <div className="flex items-center gap-2">
            <span className="text-xs text-zinc-500">Статус</span>
            <select
              className={cn(
                "rounded-xl border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900",
                "transition-all duration-200 hover:border-zinc-400 hover:bg-zinc-100",
                "focus:outline-none focus:ring-2 focus:ring-zinc-400/40",
              )}
              value={data.status}
              onChange={(e) => setStatus(e.target.value as InquiryStatus)}
              disabled={saving || deleting}
            >
              <option value="new">new</option>
              <option value="contacted">contacted</option>
              <option value="closed">closed</option>
            </select>
          </div>
        )}
      </div>

      {loading && <div className="mt-8 text-sm text-zinc-500">Зареждане…</div>}
      {err && (
        <div className="mt-6 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
          {err}
        </div>
      )}

      {!loading && data && (
        <div className="mt-6 rounded-3xl border border-zinc-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <div className="text-xs text-zinc-500">Име</div>
              <div className="text-zinc-900 font-semibold">
                {data.full_name}
              </div>
            </div>

            {/* ✅ Business + Delete (same row, delete on the right) */}
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-xs text-zinc-500">Тип бизнес</div>
                <div className="text-zinc-900">{data.business_type || "—"}</div>
              </div>

              <button
                type="button"
                onClick={() => setConfirmOpen(true)}
                disabled={saving || deleting}
                className={cn(
                  "rounded-xl border px-3 py-2 text-xs font-semibold transition disabled:opacity-60",
                  "border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100",
                )}
              >
                Изтрий
              </button>
            </div>

            <div>
              <div className="text-xs text-zinc-500">Имейл</div>
              <div className="break-all text-zinc-900">{data.email}</div>
            </div>
            <div>
              <div className="text-xs text-zinc-500">Телефон</div>
              <div className="break-all text-zinc-900">{data.phone}</div>
            </div>
          </div>

          <div className="mt-5">
            <div className="text-xs text-zinc-500 mb-1">Съобщение</div>
            <div className="whitespace-pre-wrap break-words rounded-2xl border border-zinc-200 bg-zinc-50 p-4 text-sm leading-relaxed text-zinc-900">
              {data.message}
            </div>
          </div>

          <div className="mt-5 grid sm:grid-cols-2 gap-4 text-xs">
            <div className="rounded-2xl border border-zinc-200 bg-zinc-50 p-4">
              <div className="text-zinc-500">Проследяване</div>
              <div className="mt-2 space-y-2 break-words leading-relaxed text-zinc-800">
                <div>
                  source:{" "}
                  <span className="text-zinc-900">{data.source || "—"}</span>
                </div>
                <div>
                  referrer:{" "}
                  <span className="text-zinc-900 break-all">
                    {data.referrer || "—"}
                  </span>
                </div>
                <div>
                  utm_source:{" "}
                  <span className="text-zinc-900">
                    {data.utm_source || "—"}
                  </span>
                </div>
                <div>
                  utm_medium:{" "}
                  <span className="text-zinc-900">
                    {data.utm_medium || "—"}
                  </span>
                </div>
                <div>
                  utm_campaign:{" "}
                  <span className="text-zinc-900">
                    {data.utm_campaign || "—"}
                  </span>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-zinc-200 bg-zinc-50 p-4">
              <div className="text-zinc-500">Информация</div>
              <div className="mt-2 space-y-2 break-words leading-relaxed text-zinc-800">
                <div>
                  status: <span className="text-zinc-900">{data.status}</span>
                </div>
                <div>
                  created:{" "}
                  <span className="text-zinc-900">
                    {formatDateTime(data.created_at)}
                  </span>
                </div>
                <div>
                  updated:{" "}
                  <span className="text-zinc-900">
                    {formatDateTime(data.updated_at || null)}
                  </span>
                </div>
                {data.ip !== undefined && (
                  <div>
                    ip: <span className="text-zinc-900">{data.ip || "—"}</span>
                  </div>
                )}
                {data.user_agent !== undefined && (
                  <div>
                    ua:{" "}
                    <span className="text-zinc-900 break-all">
                      {data.user_agent || "—"}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ✅ Confirm modal (no alert/confirm) */}
      <ConfirmModal
        open={confirmOpen}
        title="Изтриване на запитване?"
        description="Запитването ще бъде изтрито окончателно. Действието не може да се отмени."
        confirmText="Изтрий"
        cancelText="Отказ"
        danger
        loading={deleting}
        onClose={() => {
          if (!deleting) setConfirmOpen(false);
        }}
        onConfirm={onDelete}
      />
    </div>
  );
};

export default AdminInquiryPage;
