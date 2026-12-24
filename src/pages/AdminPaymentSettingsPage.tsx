import React from "react";
import { getAdminPaymentMethods, saveAdminPaymentMethods, type PaymentMethods } from "@/api/payments";
import { getApiErrorMessage, getApiValidationErrorMessage } from "@/api/errors";
import toast from "react-hot-toast";
import { CreditCard, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export default function AdminPaymentSettingsPage() {
  const [methods, setMethods] = React.useState<PaymentMethods>({
    cash_on_delivery: false,
    bank_transfer: false,
  });
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState("");

  React.useEffect(() => {
    const controller = new AbortController();

    getAdminPaymentMethods(controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setMethods(data);
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) setError(getApiErrorMessage(error, "Не успяхме да заредим настройките."));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => {
      controller.abort();
    };
  }, []);

  const toggle = (key: keyof PaymentMethods) => {
    setMethods((current) => ({
      ...current,
      [key]: !current[key],
    }));
  };

  async function save() {
    if (!methods.cash_on_delivery && !methods.bank_transfer) {
      toast.error("Трябва да има поне един активен начин на плащане.");
      return;
    }

    setSaving(true);

    try {
      const data = await saveAdminPaymentMethods(methods);
      setMethods(data);
      toast.success("Настройките са запазени успешно.");
    } catch (error) {
      toast.error(getApiValidationErrorMessage(error, "Не успяхме да запазим настройките."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Настройки на плащанията</h1>
        <p className="mt-2 text-sm text-neutral-500">
          Управлявай начините на плащане, които клиентите виждат при завършване
          на поръчка.
        </p>
      </div>

      <Card className="rounded-2xl border-neutral-200 bg-white p-6">
        <div className="mb-6 flex items-center gap-3">
          <CreditCard size={22} />
          <h2 className="text-lg font-bold">Активни начини на плащане</h2>
        </div>

        {loading ? (
          <p className="text-sm text-neutral-500">Зареждане...</p>
        ) : error ? (
          <p role="alert" className="text-sm text-red-600">
            {error}
          </p>
        ) : (
          <>
            {(
              [
                [
                  "cash_on_delivery",
                  "Наложен платеж",
                  "Клиентът плаща при получаване на поръчката.",
                ],
                [
                  "bank_transfer",
                  "Банков превод",
                  "Клиентът заплаща чрез банков превод.",
                ],
              ] as const
            ).map(([key, label, description]) => (
              <label
                key={key}
                className="flex cursor-pointer items-center justify-between gap-4 border-b border-neutral-100 py-5 last:border-0"
              >
                <span>
                  <span className="block font-semibold">{label}</span>
                  <span className="mt-1 block text-sm text-neutral-500">
                    {description}
                  </span>
                </span>
                <input
                  type="checkbox"
                  checked={methods[key]}
                  onChange={() => toggle(key)}
                  disabled={saving}
                  className="h-5 w-5 accent-black"
                />
              </label>
            ))}

            <div className="mt-6 flex justify-end">
              <Button
                onClick={save}
                disabled={
                  saving ||
                  (!methods.cash_on_delivery && !methods.bank_transfer)
                }
                className="gap-2 bg-black text-white hover:bg-neutral-800"
              >
                <Save size={16} />
                {saving ? "Запазване..." : "Запази промените"}
              </Button>
            </div>
          </>
        )}
      </Card>
    </div>
  );
}
