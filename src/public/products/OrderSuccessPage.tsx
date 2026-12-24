import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { isAxiosError } from "axios";
import { getOrder, type OrderAccess } from "@/api/orders";
import { useAuth } from "@/context/auth";
import PageLoader from "@/components/PageLoader";
import OrderStatusCard from "@/components/orders/OrderStatusCard";
import { readGuestOrderReceipt } from "@/features/commerce/orderReceipt";
import {
  parseOrderId,
  orderLookupFailure,
  type VerifiedOrder,
  type StatusFailure,
} from "@/features/commerce/orderStatus";

type LookupState =
  | { kind: "loading" }
  | { kind: "verified"; order: VerifiedOrder }
  | { kind: "error"; failure: StatusFailure };

export default function OrderSuccessPage() {
  const { orderId } = useParams<{ orderId: string }>();
  const { user, loading, sessionUnavailable, retrySession } = useAuth();
  const id = parseOrderId(orderId);

  if (id === null)
    return (
      <OrderStatusCard
        view="error"
        message="Не е предоставен валиден номер на поръчка."
      />
    );
  if (loading) return <PageLoader />;
  if (sessionUnavailable)
    return (
      <OrderStatusCard
        view="error"
        message="Не можем да проверим потребителската сесия."
        action={{
          label: "Опитай отново",
          onClick: () => {
            void retrySession();
          },
        }}
      />
    );

  if (user)
    return (
      <OrderLookup key={`${id}:user:${user.id}`} id={id} ownerId={user.id} />
    );

  let guestToken: string | null = null;
  try {
    guestToken = readGuestOrderReceipt(id);
  } catch {
    // Storage may be disabled. Never perform an unauthenticated lookup.
  }
  if (!guestToken)
    return (
      <OrderStatusCard view="error" message={orderLookupFailure(403).message} />
    );

  return (
    <OrderLookup
      key={`${id}:guest`}
      id={id}
      ownerId={null}
      guestToken={guestToken}
    />
  );
}

type LookupProps = { id: number } & OrderAccess;

function OrderLookup(props: LookupProps) {
  const [attempt, setAttempt] = useState(0);
  return (
    <LookupAttempt
      key={attempt}
      {...props}
      retry={() => setAttempt((value) => value + 1)}
    />
  );
}

function LookupAttempt({
  id,
  ownerId,
  guestToken,
  retry,
}: LookupProps & { retry: () => void }) {
  const [state, setState] = useState<LookupState>({ kind: "loading" });

  useEffect(() => {
    const controller = new AbortController();
    const access: OrderAccess =
      ownerId === null
        ? { ownerId: null, guestToken: guestToken ?? "" }
        : { ownerId };
    void getOrder(id, access, controller.signal)
      .then((order) => {
        if (!controller.signal.aborted) setState({ kind: "verified", order });
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setState({
            kind: "error",
            failure: orderLookupFailure(
              isAxiosError(error) ? error.response?.status : undefined,
            ),
          });
        }
      });
    return () => controller.abort();
  }, [id, ownerId, guestToken]);

  if (state.kind === "loading") return <PageLoader />;
  if (state.kind === "error")
    return (
      <OrderStatusCard
        view="error"
        message={state.failure.message}
        action={
          state.failure.retry
            ? { label: "Опитай отново", onClick: retry }
            : undefined
        }
      />
    );
  return (
    <OrderStatusCard
      view="order"
      order={state.order}
      action={{ label: "Обнови състоянието", onClick: retry }}
    />
  );
}
