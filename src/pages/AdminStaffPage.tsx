import { useInitialLoad } from "../hooks/useInitialLoad";
import { useCallback, useState, type FormEvent } from "react";
import { getApiErrorMessage } from "../api/errors";
import {
  getAdminStaff,
  createAdminStaff,
  updateAdminStaff,
  updateAdminStaffPermissions,
  updateAdminStaffStatus,
  deleteAdminStaff,
  type Staff,
} from "../api/adminStaff";
import { AdminStatCards } from "../components/admin/AdminListControls";
import ConfirmModal from "../components/ui/ConfirmModal";
import { Button } from "../components/ui/button";

const labels: Record<string, string> = {
  "users.manage": "Клиенти",
  "cards.manage": "Визитки",
  "subscriptions.manage": "Абонаменти",
  "payments.confirm": "Потвърждаване на плащания",
  "orders.manage": "Поръчки",
  "products.manage": "Продукти",
  "categories.manage": "Категории",
  "site.manage": "Съдържание на сайта",
  "analytics.view": "Анализи",
  "inquiries.manage": "Запитвания",
  "notifications.manage": "Известия",
};
const field =
  "w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm";

export default function AdminStaffPage() {
  const [staff, setStaff] = useState<Staff[]>([]);
  const [available, setAvailable] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [mode, setMode] = useState<"create" | "edit" | "permissions" | null>(
    null,
  );
  const [target, setTarget] = useState<Staff | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [permissions, setPermissions] = useState<string[]>([]);
  const [confirm, setConfirm] = useState<{
    staff: Staff;
    action: "status" | "delete";
  } | null>(null);
  const request = useCallback((signal?: AbortSignal) => {
    return getAdminStaff()
      .then((data) => {
        if (signal?.aborted) return;
        setStaff(data.staff);
        setAvailable(data.available_permissions);
      })
      .catch((err: unknown) => {
        if (signal?.aborted) return;
        setError(getApiErrorMessage(err, "Операцията не беше изпълнена. Проверете връзката и опитайте отново."));
      })
      .finally(() => {
        if (!signal?.aborted) setLoading(false);
      });
  }, []);

  useInitialLoad(request);

  const load = useCallback(() => {
    setLoading(true);
    return request();
  }, [request]);
  function open(
    next: "create" | "edit" | "permissions",
    item: Staff | null = null,
  ) {
    setError("");
    setTarget(item);
    setName(item?.name ?? "");
    setEmail(item?.email ?? "");
    setPassword("");
    setPermissions(item?.permissions ?? []);
    setMode(next);
  }
  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      if (mode === "create")
        await createAdminStaff({ name, email, password, permissions });
      else if (target && mode === "edit")
        await updateAdminStaff(target.id, { name, email });
      else if (target && mode === "permissions")
        await updateAdminStaffPermissions(target.id, permissions);
      setMode(null);
      setPassword("");
      await load();
    } catch (e) {
      setError(
        getApiErrorMessage(
          e,
          "Операцията не беше изпълнена. Проверете връзката и опитайте отново.",
        ),
      );
    } finally {
      setBusy(false);
    }
  }
  async function perform() {
    if (!confirm) return;
    setBusy(true);
    setError("");
    try {
      if (confirm.action === "delete") await deleteAdminStaff(confirm.staff.id);
      else
        await updateAdminStaffStatus(
          confirm.staff.id,
          !confirm.staff.is_active,
        );
      setConfirm(null);
      await load();
    } catch (e) {
      setError(
        getApiErrorMessage(
          e,
          "Операцията не беше изпълнена. Проверете връзката и опитайте отново.",
        ),
      );
      setConfirm(null);
    } finally {
      setBusy(false);
    }
  }
  const filtered = staff.filter((s) =>
    `${s.name} ${s.email}`.toLowerCase().includes(search.toLowerCase()),
  );
  return (
    <section className="space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Служители</h1>
          <p className="text-sm text-zinc-500">
            Управление на административния достъп.
          </p>
        </div>
        <Button
          disabled={busy || loading || !!mode}
          onClick={() => open("create")}
        >
          Нов служител
        </Button>
      </header>
      <AdminStatCards
        items={[
          {
            label: "Общо служители",
            value: loading ? undefined : staff.length,
          },
          {
            label: "Активни",
            value: loading
              ? undefined
              : staff.filter((s) => s.is_active).length,
            tone: "success",
          },
          {
            label: "Блокирани",
            value: loading
              ? undefined
              : staff.filter((s) => !s.is_active).length,
            tone: "danger",
          },
        ]}
      />
      {error && (
        <p
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700"
        >
          {error}
        </p>
      )}
      {mode && (
        <form
          onSubmit={save}
          className="space-y-4 rounded-2xl border border-zinc-200 bg-white p-5"
        >
          <h2 className="font-bold">
            {mode === "create"
              ? "Нов служител"
              : mode === "edit"
                ? "Редактиране на служител"
                : `Права: ${target?.name}`}
          </h2>
          {mode !== "permissions" && (
            <div className="grid gap-3 md:grid-cols-2">
              <label>
                Име
                <input
                  className={field}
                  required
                  maxLength={255}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </label>
              <label>
                Имейл
                <input
                  className={field}
                  required
                  type="email"
                  maxLength={255}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </label>
            </div>
          )}
          {mode === "create" && (
            <label className="block">
              Парола (12–72 символа)
              <input
                className={field}
                type="password"
                autoComplete="new-password"
                required
                minLength={12}
                maxLength={72}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </label>
          )}
          {mode !== "edit" && (
            <fieldset className="grid gap-3 sm:grid-cols-2">
              <legend className="mb-3 font-semibold">Индивидуални права</legend>
              {available.map((p) => (
                <label
                  key={p}
                  className="flex items-center gap-2 rounded-xl border border-zinc-200 p-3 text-sm"
                >
                  <input
                    type="checkbox"
                    checked={permissions.includes(p)}
                    onChange={(e) =>
                      setPermissions((old) =>
                        e.target.checked
                          ? [...old, p]
                          : old.filter((x) => x !== p),
                      )
                    }
                  />
                  {labels[p] ?? p}
                </label>
              ))}
            </fieldset>
          )}
          <div className="flex gap-2">
            <Button disabled={busy} type="submit">
              Запази
            </Button>
            <Button
              disabled={busy}
              type="button"
              variant="outline"
              onClick={() => {
                setMode(null);
                setPassword("");
              }}
            >
              Отказ
            </Button>
          </div>
        </form>
      )}
      <div className="flex gap-2">
        <input
          aria-label="Търсене на служители"
          placeholder="Търсене по име или имейл..."
          className={field}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <Button
          variant="outline"
          disabled={loading || busy}
          onClick={() => {
            setError("");
            void load();
          }}
        >
          Обнови
        </Button>
      </div>
      <div className="overflow-x-auto rounded-2xl border border-zinc-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-zinc-50">
            <tr>
              {["Име / имейл", "Статус", "Права", "Действия"].map((t) => (
                <th key={t} className="p-4">
                  {t}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtered.map((s) => (
              <tr key={s.id} className="border-t border-zinc-100">
                <td className="p-4">
                  <strong>{s.name}</strong>
                  <div className="text-zinc-500">{s.email}</div>
                </td>
                <td className="p-4">{s.is_active ? "Активен" : "Блокиран"}</td>
                <td className="p-4">{s.permissions?.length ?? 0}</td>
                <td className="p-4">
                  <div className="flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={busy || !!mode}
                      onClick={() => open("edit", s)}
                    >
                      Редактирай
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={busy || !!mode}
                      onClick={() => open("permissions", s)}
                    >
                      Права
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={busy || !!mode}
                      onClick={() => setConfirm({ staff: s, action: "status" })}
                    >
                      {s.is_active ? "Блокирай" : "Активирай"}
                    </Button>
                    {!s.is_active && (
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={busy || !!mode}
                        onClick={() =>
                          setConfirm({ staff: s, action: "delete" })
                        }
                      >
                        Изтрий
                      </Button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {loading ? (
          <p className="p-8 text-center">Зареждане...</p>
        ) : (
          filtered.length === 0 && (
            <p className="p-8 text-center text-zinc-500">
              Няма намерени служители.
            </p>
          )
        )}
      </div>
      <ConfirmModal
        open={!!confirm}
        title="Потвърждение"
        description={`${confirm?.action === "delete" ? "Изтриване" : confirm?.staff.is_active ? "Блокиране" : "Активиране"}: ${confirm?.staff.name ?? ""}`}
        danger={
          confirm?.action === "delete" || confirm?.staff.is_active === true
        }
        loading={busy}
        onClose={() => setConfirm(null)}
        onConfirm={() => void perform()}
      />
    </section>
  );
}
