import React from "react";
import { useSearchParams } from "react-router-dom";

import { confirmOrderByEmail } from "@/api/orders";
import { getApiErrorMessage } from "@/api/errors";
import PageLoader from "@/components/PageLoader";
import OrderStatusCard from "@/components/orders/OrderStatusCard";

type State = "loading" | "success" | "error";

type OrderConfirmationProps = {
  orderId: number | null;
  token: string | null;
};

export default function OrderConfirmPage() {
  const [params] = useSearchParams();

  const rawOrderId = params.get("order_id") ?? "";
  const parsedOrderId = Number(rawOrderId);

  const orderId =
    /^[1-9]\d*$/.test(rawOrderId) && Number.isSafeInteger(parsedOrderId)
      ? parsedOrderId
      : null;

  const token = params.get("token")?.trim() || null;

  return (
    <OrderConfirmation
      key={JSON.stringify([orderId, token])}
      orderId={orderId}
      token={token}
    />
  );
}

function OrderConfirmation({ orderId, token }: OrderConfirmationProps) {
  const validParams = orderId !== null && token !== null;

  const [state, setState] = React.useState<State>(
    validParams ? "loading" : "error",
  );

  const [error, setError] = React.useState<string | null>(
    validParams ? null : "Линкът за потвърждение е непълен или невалиден.",
  );

  const requestRef = React.useRef<ReturnType<
    typeof confirmOrderByEmail
  > | null>(null);

  React.useEffect(() => {
    if (orderId === null || !token) return;

    let alive = true;

    const request =
      requestRef.current ??
      (requestRef.current = confirmOrderByEmail(orderId, token));

    request
      .then(() => {
        if (!alive) return;

        setState("success");
      })
      .catch((error: unknown) => {
        if (!alive) return;

        setError(
          getApiErrorMessage(
            error,
            "Линкът е невалиден, изтекъл или вече използван.",
          ),
        );

        setState("error");
      });

    return () => {
      alive = false;
    };
  }, [orderId, token]);

  if (state === "loading") {
    return <PageLoader />;
  }

  if (state === "error") {
    return <OrderStatusCard status="error" error={error} />;
  }

  return <OrderStatusCard status="confirmed" orderId={orderId} />;
}
