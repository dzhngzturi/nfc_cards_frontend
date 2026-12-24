import { useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { isAxiosError } from "axios";
import { confirmOrderByEmail } from "@/api/orders";
import PageLoader from "@/components/PageLoader";
import OrderStatusCard from "@/components/orders/OrderStatusCard";
import {
  parseConfirmationLink,
  confirmationFailure,
  type StatusFailure,
} from "@/features/commerce/orderStatus";

type State =
  | { kind: "ready" | "loading" | "success" }
  | { kind: "error"; failure: StatusFailure };

export default function OrderConfirmPage() {
  const [params] = useSearchParams();
  const link = parseConfirmationLink(params);
  if (!link)
    return (
      <OrderStatusCard
        view="error"
        message="Линкът за потвърждение е непълен или невалиден."
      />
    );
  return (
    <OrderConfirmation
      key={JSON.stringify([link.orderId, link.token])}
      {...link}
    />
  );
}

function OrderConfirmation({
  orderId,
  token,
}: {
  orderId: number;
  token: string;
}) {
  const [state, setState] = useState<State>({ kind: "ready" });
  const inFlight = useRef(false);

  // The token is one-time. Rendering, refreshing and prefetching this page
  // must not use it. Only a deliberate user action sends the confirmation.
  async function confirm() {
    if (
      inFlight.current ||
      state.kind === "success" ||
      (state.kind === "error" && !state.failure.retry)
    )
      return;
    inFlight.current = true;
    setState({ kind: "loading" });
    try {
      await confirmOrderByEmail(orderId, token);
      setState({ kind: "success" });
    } catch (error) {
      setState({
        kind: "error",
        failure: confirmationFailure(
          isAxiosError(error) ? error.response?.status : undefined,
        ),
      });
    } finally {
      inFlight.current = false;
    }
  }

  const statusLink = `/order-success/${orderId}`;
  if (state.kind === "loading") return <PageLoader />;
  if (state.kind === "success")
    return (
      <OrderStatusCard
        view="emailConfirmed"
        orderId={orderId}
        statusLink={statusLink}
      />
    );
  if (state.kind === "error")
    return (
      <OrderStatusCard
        view="error"
        message={state.failure.message}
        statusLink={statusLink}
        action={
          state.failure.retry
            ? {
                label: "Опитай отново",
                onClick: () => {
                  void confirm();
                },
              }
            : undefined
        }
      />
    );
  return (
    <OrderStatusCard
      view="confirm"
      orderId={orderId}
      action={{
        label: "Потвърди имейла",
        onClick: () => {
          void confirm();
        },
      }}
    />
  );
}
