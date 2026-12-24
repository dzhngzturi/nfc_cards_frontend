import { getAdminPermissionLabel } from "../context/auth";
import { useRemoteResource } from "../hooks/useRemoteResource";
import { useExclusiveOperation } from "../hooks/useExclusiveOperation";
import { useState, type FormEvent } from "react";
import { getApiErrorMessage, getAccountFormErrorMessage } from "../api/errors";
import NewAccountPasswordField from "../components/admin/NewAccountPasswordField";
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

const field =
  "w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm";

export default function AdminStaffPage() {
  const collection = useRemoteResource(getAdminStaff, "Неуспешно зареждане на служителите.");
  const { data, error: readError, refresh } = collection;
  const staff = data?.staff ?? [];
  const available = data?.available_permissions ?? [];
  const loading = collection.status === "loading";
  const operation = useExclusiveOperation();
  const busy = operation.busy;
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
  function open(
    next: "create" | "edit" | "permissions",
    item: Staff | null = null,
  ) {
    if (!data || operation.isRunning() || confirm) return;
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
    if (!data || !mode || (mode !== "create" && (!target || !data.staff.some(row => row.id === target.id))) || !operation.begin()) return;
    setError("");
    try {
      if (mode === "create")
        await createAdminStaff({ name, email, password, permissions });
      else if (target && mode === "edit")
        await updateAdminStaff(target.id, { name, email });
      else if (target && mode === "permissions")
        await updateAdminStaffPermissions(target.id, permissions);
      if (!operation.isMounted()) return;
      setMode(null);
      setPassword("");
    } catch (e) {
      const fallback = "Операцията не беше изпълнена. Проверете връзката и опитайте отново.";
      if (operation.isMounted()) setError(mode === "permissions"
        ? getApiErrorMessage(e, fallback)
        : getAccountFormErrorMessage(e, fallback));
    } finally {
      if (operation.isMounted()) refresh();
      operation.finish();
    }
  }
  async function perform() {
    if (!confirm || !data?.staff.some(row => row.id === confirm.staff.id &&
      row.is_active === confirm.staff.is_active) ||
      (confirm.action === "delete" && confirm.staff.is_active) || !operation.begin()) return;
    setError("");
    try {
      if (confirm.action === "delete") await deleteAdminStaff(confirm.staff.id);
      else await updateAdminStaffStatus(confirm.staff.id, !confirm.staff.is_active);
    } catch (e) {
      if (operation.isMounted()) setError(getApiErrorMessage(e,
        "Операцията не беше изпълнена. Проверете връзката и опитайте отново."));
    } finally {
      if (operation.isMounted()) {
        setConfirm(null);
        refresh();
      }
      operation.finish();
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
          disabled={busy || !data || !!mode || !!confirm}
          onClick={() => open("create")}
        >
          Нов служител
        </Button>
      </header>
      <AdminStatCards
        items={[
          {
            label: "Общо служители",
            value: !data ? undefined : staff.length,
          },
          {
            label: "Активни",
            value: !data
              ? undefined
              : staff.filter((s) => s.is_active).length,
            tone: "success",
          },
          {
            label: "Блокирани",
            value: !data
              ? undefined
              : staff.filter((s) => !s.is_active).length,
            tone: "danger",
          },
        ]}
      />
      {(readError || error) && (
        <p
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700"
        >
          {readError || error}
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
                  disabled={busy}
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
                  disabled={busy}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </label>
            </div>
          )}
          {mode === "create" && (
            <NewAccountPasswordField
              id="new-staff-password"
              value={password}
              onChange={setPassword}
              inputClass={field}
              labelClass="block"
              disabled={busy}
            />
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
                    disabled={busy}
                    checked={permissions.includes(p)}
                    onChange={(e) =>
                      setPermissions((old) =>
                        e.target.checked
                          ? [...old, p]
                          : old.filter((x) => x !== p),
                      )
                    }
                  />
                  {getAdminPermissionLabel(p)}
                </label>
              ))}
            </fieldset>
          )}
          <div className="flex gap-2">
            <Button disabled={busy || !data || (mode !== "create" && (!target || !data.staff.some(row => row.id === target.id)))} type="submit">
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
          disabled={loading || busy || !!confirm}
          onClick={refresh}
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
                      disabled={busy || !!mode || !!confirm}
                      onClick={() => open("edit", s)}
                    >
                      Редактирай
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={busy || !!mode || !!confirm}
                      onClick={() => open("permissions", s)}
                    >
                      Права
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={busy || !!mode || !!confirm}
                      onClick={() => setConfirm({ staff: s, action: "status" })}
                    >
                      {s.is_active ? "Блокирай" : "Активирай"}
                    </Button>
                    {!s.is_active && (
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={busy || !!mode || !!confirm}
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
        ) : readError ? null : (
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
        onClose={() => { if (!operation.isRunning()) setConfirm(null); }}
        onConfirm={() => void perform()}
      />
    </section>
  );
}
