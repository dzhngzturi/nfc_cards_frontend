import { useParams } from "react-router-dom";
import OrderStatusCard from "@/components/orders/OrderStatusCard";

export default function OrderSuccessPage() {
  const { orderId } = useParams<{ orderId: string }>();

  const validOrderId =
    typeof orderId === "string" &&
    /^[1-9]\d*$/.test(orderId) &&
    Number.isSafeInteger(Number(orderId));

  if (!validOrderId) {
    return (
      <OrderStatusCard
        status="error"
        error="Не е предоставен валиден номер на поръчка."
      />
    );
  }

  return <OrderStatusCard status="pending" orderId={orderId} />;
}
