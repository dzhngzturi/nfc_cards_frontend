import React from "react";
import { Link, useSearchParams } from "react-router-dom";
import { CheckCircle2, AlertTriangle, Loader2 } from "lucide-react";

import { confirmOrderByEmail } from "@/api/orders";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { getApiErrorMessage } from "@/api/errors";

type State = "loading" | "success" | "already" | "error";

const OrderConfirmPage: React.FC = () => {
  const [params] = useSearchParams();
  const token = params.get("token");

  const [state, setState] = React.useState<State>("loading");
  const [orderId, setOrderId] = React.useState<number | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!token) {
      setState("error");
      setError("Липсва токен за потвърждение.");
      return;
    }

    (async () => {
      try {
        const res = await confirmOrderByEmail(token);

        if (res.message === "Already confirmed") {
          setState("already");
          setOrderId(res.order_id ?? null);
          return;
        }

        setState("success");
        setOrderId(res.order_id ?? null);
      } catch (e: unknown) {
        console.error(e);
        setState("error");

        setError(getApiErrorMessage(e, "Линкът е невалиден или е изтекъл."));
      }
    })();
  }, [token]);

  return (
    <div className="min-h-screen relative overflow-hidden bg-slate-50">
      {/* homepage-like soft background */}
      <div className="absolute -top-24 left-1/2 h-[520px] w-[520px] -translate-x-1/2 rounded-full bg-sky-200/60 blur-3xl" />
      <div className="absolute top-40 right-[-120px] h-[520px] w-[520px] rounded-full bg-cyan-200/50 blur-3xl" />
      <div className="absolute bottom-[-200px] left-[-120px] h-[520px] w-[520px] rounded-full bg-emerald-200/50 blur-3xl" />

      <div className="relative max-w-xl mx-auto px-6 py-24">
        <Card className="rounded-3xl border-slate-200/70 bg-white/80 backdrop-blur p-8 text-center">
          {/* LOADING */}
          {state === "loading" && (
            <div className="flex flex-col items-center gap-4">
              <Loader2 className="animate-spin text-sky-600" size={36} />
              <div className="text-lg font-semibold text-slate-900">
                Потвърждаваме поръчката…
              </div>
              <div className="text-sm text-slate-600">
                Моля изчакай няколко секунди.
              </div>
            </div>
          )}

          {/* SUCCESS */}
          {state === "success" && (
            <div className="flex flex-col items-center gap-4">
              <CheckCircle2 className="text-emerald-600" size={48} />
              <div className="text-2xl font-extrabold text-slate-900">
                Поръчката е потвърдена 🎉
              </div>
              <div className="text-slate-600">
                Благодарим ти! Ще се свържем с теб при нужда.
              </div>

              {orderId && (
                <Link to={`/order/${orderId}`}>
                  <Button className="rounded-2xl h-12 mt-4">
                    Виж поръчката #{orderId}
                  </Button>
                </Link>
              )}
            </div>
          )}

          {/* ALREADY CONFIRMED */}
          {state === "already" && (
            <div className="flex flex-col items-center gap-4">
              <CheckCircle2 className="text-sky-600" size={48} />
              <div className="text-2xl font-extrabold text-slate-900">
                Поръчката вече е потвърдена
              </div>
              <div className="text-slate-600">
                Няма нужда от допълнителни действия.
              </div>

              {orderId && (
                <Link to={`/order/${orderId}`}>
                  <Button className="rounded-2xl h-12 mt-4">
                    Виж поръчката #{orderId}
                  </Button>
                </Link>
              )}
            </div>
          )}

          {/* ERROR */}
          {state === "error" && (
            <div className="flex flex-col items-center gap-4">
              <AlertTriangle className="text-red-600" size={48} />
              <div className="text-2xl font-extrabold text-slate-900">
                Потвърждението не бе успешно
              </div>
              <div className="text-slate-600">{error}</div>

              <Link to="/products">
                <Button variant="outline" className="rounded-2xl h-12 mt-4">
                  Към продуктите
                </Button>
              </Link>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
};

export default OrderConfirmPage;
