import { useRemoteResource } from "../hooks/useRemoteResource";
import { useExclusiveOperation } from "../hooks/useExclusiveOperation";
import AdminTableState from "../components/admin/AdminTableState";
// src/pages/AdminUsersPage.tsx
import React, { useMemo, useState } from "react";
import {
  getAdminUsers,
  createAdminUser,
  deleteAdminUser,
  updateAdminUserStatus,
  type AdminUser,
} from "../api/adminUsers";
import ConfirmModal from "../components/ui/ConfirmModal";
import SimpleSelect from "../components/SimpleSelect";
import { isAdministrativeRole, type Role } from "../context/auth";
import { AdminStatCards } from "../components/admin/AdminListControls";
import { formatDate } from "../utils/formatDate";
import { RefreshCw, Search, ShieldCheck, Trash2, UserPlus } from "lucide-react";
import { useConfirmation } from "../hooks/useConfirmation";
import { getApiErrorMessage, getAccountFormErrorMessage } from "../api/errors";
import NewAccountPasswordField from "../components/admin/NewAccountPasswordField";

const inputClass =
  "w-full rounded-xl border border-zinc-200 bg-white px-3.5 py-2.5 text-sm text-zinc-900 placeholder:text-zinc-400 outline-none transition focus:border-zinc-500 focus:ring-2 focus:ring-zinc-100";
const labelClass = "mb-1.5 block text-xs font-medium text-zinc-600";
const secondaryButton =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-zinc-200 bg-white px-4 py-2.5 text-sm font-medium text-zinc-700 transition hover:border-zinc-300 hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-50";

const emptyUsers: AdminUser[] = [];

const AdminUsersPage: React.FC = () => {
  const collection = useRemoteResource(getAdminUsers, "Грешка при зареждане на потребителите.");
  const { data, error: readError, refresh } = collection;
  const users = data ?? emptyUsers;
  const loading = collection.status === "loading";
  const operation = useExclusiveOperation();
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [creating, setCreating] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const confirmation = useConfirmation();
  const [updatingStatusId, setUpdatingStatusId] = useState<number | null>(null);
  const [newName, setNewName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newRole, setNewRole] = useState<Role>("user");
  const [search, setSearch] = useState("");

  const handleCreate = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!data || !operation.begin()) return;
    setError("");
    setSuccess("");
    setCreating(true);
    try {
      await createAdminUser({
        name: newName,
        email: newEmail,
        password: newPassword,
        role: newRole,
      });
      if (!operation.isMounted()) return;
      setNewName("");
      setNewEmail("");
      setNewPassword("");
      setNewRole("user");
      setSuccess("Потребителят е създаден успешно.");
    } catch (err) {
      if (operation.isMounted()) setError(getAccountFormErrorMessage(
        err, "Грешка при създаване на потребителя. Проверете въведените данни.",
      ));
    } finally {
      if (operation.isMounted()) {
        setCreating(false);
        refresh();
      }
      operation.finish();
    }
  };

  const handleDelete = async (user: AdminUser) => {
    if (!data?.some(row => row.id === user.id && row.role === "user") || !operation.begin()) return;
    setError("");
    setSuccess("");
    setDeletingId(user.id);
    try {
      await deleteAdminUser(user.id);
      if (operation.isMounted()) setSuccess("Потребителят е изтрит успешно.");
    } catch (err) {
      if (operation.isMounted()) setError(getApiErrorMessage(err, "Грешка при изтриване на потребителя."));
    } finally {
      if (operation.isMounted()) {
        setDeletingId(null);
        refresh();
      }
      operation.finish();
    }
  };

  const handleStatusChange = async (user: AdminUser) => {
    if (!data?.some(row => row.id === user.id && row.role === "user" &&
      row.is_active === user.is_active) || !operation.begin()) return;
    const nextStatus = !user.is_active;
    setError("");
    setSuccess("");
    setUpdatingStatusId(user.id);
    try {
      await updateAdminUserStatus(user.id, nextStatus);
      if (operation.isMounted()) setSuccess(
        nextStatus ? "Потребителят е активиран успешно." : "Потребителят е деактивиран успешно.",
      );
    } catch (err) {
      if (operation.isMounted()) setError(getApiErrorMessage(err, "Грешка при промяна на статуса на потребителя."));
    } finally {
      if (operation.isMounted()) {
        setUpdatingStatusId(null);
        refresh();
      }
      operation.finish();
    }
  };

  const filteredUsers = useMemo(() => {
    const query = search.trim().toLocaleLowerCase("bg-BG");
    if (!query) return users;
    return users.filter((user) =>
      `${user.name} ${user.email}`.toLocaleLowerCase("bg-BG").includes(query),
    );
  }, [users, search]);

  const adminCount = users.filter((user) =>
    isAdministrativeRole(user.role),
  ).length;

  return (
    <div className="min-h-[calc(100vh-80px)] bg-[#fafaf9] px-4 py-8 text-zinc-900 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl space-y-6">
        <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="mb-2 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-zinc-500">
              <ShieldCheck size={15} /> Администрация
            </div>
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
              Потребители
            </h1>
            <p className="mt-1 text-sm text-zinc-500">
              Управление на потребителите и достъпа до NFC Cards.
            </p>
          </div>
          <button
            type="button"
            onClick={refresh}
            disabled={loading || operation.busy}
            className={secondaryButton}
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />{" "}
            Обнови
          </button>
        </header>

        <AdminStatCards
          items={[
            {
              label: "Общо потребители",
              value: !data ? undefined : users.length,
            },
            {
              label: "Администратори",
              value: !data ? undefined : adminCount,
            },
            {
              label: "Потребители",
              value: !data ? undefined : users.length - adminCount,
            },
          ]}
        />

        {error && (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            {error}
          </div>
        )}
        {success && (
          <div
            role="status"
            className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
          >
            {success}
          </div>
        )}

        <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="mb-5 flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-zinc-100">
              <UserPlus size={18} />
            </span>
            <div>
              <h2 className="text-base font-semibold">Добави нов потребител</h2>
              <p className="text-xs text-zinc-500">
                Създай профил и избери роля за достъп.
              </p>
            </div>
          </div>
          <form
            onSubmit={handleCreate}
            className="grid grid-cols-1 items-start gap-3 sm:grid-cols-2 lg:grid-cols-5"
          >
            <div>
              <label htmlFor="new-user-name" className={labelClass}>
                Име
              </label>
              <input
                id="new-user-name"
                disabled={operation.busy || !data}
                className={inputClass}
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Иван Петров"
                autoComplete="off"
                required
              />
            </div>
            <div>
              <label htmlFor="new-user-email" className={labelClass}>
                Имейл
              </label>
              <input
                id="new-user-email"
                disabled={operation.busy || !data}
                className={inputClass}
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                type="email"
                placeholder="ivan@example.com"
                autoComplete="off"
                required
              />
            </div>
            <NewAccountPasswordField
              id="new-user-password"
              value={newPassword}
              onChange={setNewPassword}
              inputClass={inputClass}
              labelClass={labelClass}
              disabled={operation.busy || !data}
            />
            <div>
              <label htmlFor="new-user-role" className={labelClass}>
                Роля
              </label>
              <SimpleSelect<Role>
                id="new-user-role"
                disabled={operation.busy || !data}
                value={newRole}
                onChange={setNewRole}
                options={[{ value: "user", label: "Потребител" }]}
              />
            </div>
            <button
              type="submit"
              disabled={operation.busy || !data}
              className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl bg-zinc-950 sm:mt-[22px] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <UserPlus size={16} /> {creating ? "Създаване..." : "Добави"}
            </button>
          </form>
        </section>

        <section className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm">
          <div className="flex flex-col justify-between gap-4 border-b border-zinc-100 p-5 sm:flex-row sm:items-center sm:p-6">
            <div>
              <h2 className="text-base font-semibold">Всички потребители</h2>
              <p className="mt-1 text-xs text-zinc-500">
                {data ? `Показани ${filteredUsers.length} от ${users.length}` : "—"}
              </p>
            </div>
            <div className="relative w-full sm:w-80">
              <Search
                size={16}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400"
              />
              <input
                aria-label="Търси потребители"
                className={`${inputClass} pl-9`}
                placeholder="Търси по име или имейл..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-[680px] w-full text-left text-sm">
              <thead className="bg-zinc-50 text-xs font-medium uppercase tracking-wide text-zinc-500">
                <tr>
                  <th className="px-5 py-3.5 font-medium">Потребител</th>
                  <th className="px-5 py-3.5 font-medium">Роля</th>
                  <th className="px-5 py-3.5 font-medium">Статус</th>
                  <th className="px-5 py-3.5 font-medium">Създаден</th>
                  <th className="px-5 py-3.5 text-right font-medium">
                    Действия
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {loading ? (
                  <AdminTableState colSpan={5}>
                    Зареждане на потребителите...
                  </AdminTableState>
                ) : readError ? (
                  <AdminTableState colSpan={5} className="text-red-700">{readError}</AdminTableState>
                ) : filteredUsers.length === 0 ? (
                  <AdminTableState colSpan={5}>
                    Няма намерени потребители.
                  </AdminTableState>
                ) : (
                  filteredUsers.map((user) => (
                    <tr
                      key={user.id}
                      className="transition hover:bg-zinc-50/70"
                    >
                      <td className="px-5 py-4">
                        <div className="font-medium text-zinc-900">
                          {user.name}
                        </div>
                        <div className="mt-0.5 text-xs text-zinc-500">
                          {user.email}
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-medium ${isAdministrativeRole(user.role) ? "border-zinc-300 bg-zinc-100 text-zinc-900" : "border-zinc-200 bg-white text-zinc-600"}`}
                        >
                          {user.role === "super_admin"
                            ? "Супер администратор"
                            : isAdministrativeRole(user.role)
                              ? "Администратор"
                              : "Потребител"}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex whitespace-nowrap rounded-full border px-2.5 py-1 text-xs font-medium ${
                            user.is_active
                              ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                              : "border-red-200 bg-red-50 text-red-700"
                          }`}
                        >
                          {user.is_active ? "Активен" : "Деактивиран"}
                        </span>
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 text-xs text-zinc-500">
                        {formatDate(user.created_at, true)}
                      </td>

                      <td className="px-5 py-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            disabled={
                              operation.busy ||
                              updatingStatusId !== null ||
                              deletingId !== null ||
                              user.role !== "user"
                            }
                            onClick={() =>
                              confirmation.request(
                                user.is_active
                                  ? `Сигурни ли сте, че искате да деактивирате ${user.name}? Достъпът до акаунта и публичната визитка ще бъде спрян. Данните и срокът на абонамента остават непроменени.`
                                  : `Сигурни ли сте, че искате да активирате ${user.name}?`,
                                () => handleStatusChange(user),
                                user.is_active,
                                {
                                  title: user.is_active
                                    ? "Деактивиране на потребител"
                                    : "Активиране на потребител",
                                  confirmText: user.is_active
                                    ? "Деактивирай"
                                    : "Активирай",
                                },
                              )
                            }
                            className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border px-3 py-2 text-xs font-medium transition disabled:cursor-not-allowed disabled:opacity-50 ${
                              user.is_active
                                ? "border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-100"
                                : "border-emerald-200 bg-white text-emerald-700 hover:bg-emerald-50"
                            }`}
                          >
                            {updatingStatusId === user.id
                              ? "Обработка..."
                              : user.is_active
                                ? "Деактивирай"
                                : "Активирай"}
                          </button>

                          <button
                            type="button"
                            disabled={
                              operation.busy ||
                              deletingId !== null ||
                              updatingStatusId !== null ||
                              isAdministrativeRole(user.role)
                            }
                            onClick={() =>
                              confirmation.request(
                                `Сигурни ли сте, че искате да изтриете ${user.name} (${user.email})?`,
                                () => handleDelete(user),
                                true,
                                {
                                  title: "Изтриване на потребител",
                                  confirmText: "Изтрий",
                                },
                              )
                            }
                            className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-2 text-xs font-medium text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            <Trash2 size={14} />{" "}
                            {deletingId === user.id ? "Изтриване..." : "Изтрий"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
      <ConfirmModal {...confirmation.modalProps} />
    </div>
  );
};

export default AdminUsersPage;
