import { Link } from "react-router-dom";
import {
  Mail,
  Check,
  AlertCircle,
  ArrowRight,
  Package,
  MailCheck,
  Truck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  ORDER_LABELS,
  PAYMENT_LABELS,
  type VerifiedOrder,
} from "@/features/commerce/orderStatus";
import { formatPrice } from "@/utils/formatPrice";

type Action = { label: string; onClick: () => void };
type Props =
  | { view: "order"; order: VerifiedOrder; action: Action }
  | { view: "confirm"; action: Action; orderId: number }
  | { view: "emailConfirmed"; orderId: number; statusLink: string }
  | { view: "error"; message: string; action?: Action; statusLink?: string };

const orderDescriptions = {
  pending: "Поръчката е записана и очаква обработка от нашия екип.",
  confirmed: "Нашият екип е потвърдил поръчката.",
  processing: "Нашият екип обработва поръчката.",
  shipped: "Поръчката е отбелязана като изпратена.",
  completed: "Поръчката е отбелязана като завършена.",
  cancelled: "Поръчката е отказана. При въпроси се свържи с нас.",
};

function OrderProgress({ order }: { order: VerifiedOrder }) {
  const steps = [
    "pending",
    "confirmed",
    "processing",
    "shipped",
    "completed",
  ] as const;
  const labels = [
    "Приета",
    "Потвърдена",
    "Обработка",
    "Изпратена",
    "Завършена",
  ];
  if (order.status === "cancelled") return null;
  const current = steps.indexOf(order.status);
  return (
    <ol
      aria-label="Етапи на поръчката"
      className="relative grid grid-cols-5 gap-1"
    >
      {steps.map((step, index) => (
        <li
          key={step}
          aria-current={index === current ? "step" : undefined}
          className="flex flex-col items-center gap-2"
        >
          <div
            className={`flex h-8 w-8 items-center justify-center rounded-full border-2 text-xs font-semibold ${
              index < current
                ? "border-emerald-600 bg-emerald-600 text-white"
                : index === current
                  ? "border-neutral-900 bg-neutral-900 text-white"
                  : "border-neutral-200 bg-neutral-100 text-neutral-500"
            }`}
          >
            {index < current ? (
              <Check size={16} aria-hidden="true" />
            ) : (
              index + 1
            )}
          </div>
          <span
            className={`text-center text-[10px] sm:text-xs ${index <= current ? "font-semibold text-neutral-900" : "text-neutral-500"}`}
          >
            {labels[index]}
          </span>
        </li>
      ))}
    </ol>
  );
}

export default function OrderStatusCard(props: Props) {
  const order = props.view === "order" ? props.order : null;
  const cancelled = order?.status === "cancelled";
  const isError = props.view === "error";
  const emailConfirmed = props.view === "emailConfirmed";
  const isConfirm = props.view === "confirm";
  const Icon =
    isError || cancelled
      ? AlertCircle
      : emailConfirmed
        ? MailCheck
        : isConfirm || (order?.status === "pending" && !order.emailConfirmed)
          ? Mail
          : order?.status === "shipped"
            ? Truck
            : order?.status === "completed"
              ? Check
              : Package;
  const iconClass =
    isError || cancelled
      ? "bg-red-600 text-white"
      : emailConfirmed || order?.status === "completed"
        ? "bg-emerald-600 text-white"
        : "bg-neutral-900 text-white";
  const ringClass =
    isError || cancelled
      ? "bg-red-50"
      : emailConfirmed || order?.status === "completed"
        ? "bg-emerald-50"
        : "bg-neutral-100";
  const heading = order
    ? ORDER_LABELS[order.status]
    : isError
      ? "Възникна проблем"
      : emailConfirmed
        ? "Имейлът е потвърден"
        : "Потвърди имейла си";
  const description = order
    ? orderDescriptions[order.status]
    : props.view === "error"
      ? props.message
      : props.view === "emailConfirmed"
        ? "Успешно потвърди имейла за поръчката. Това не е потвърждение на плащане или доставка."
        : "Натисни бутона, за да потвърдиш имейла, използван при поръчката.";
  const orderId = order?.id ?? ("orderId" in props ? props.orderId : null);
  const action = "action" in props ? props.action : undefined;
  const statusLink = "statusLink" in props ? props.statusLink : undefined;

  return (
    <main className="relative min-h-[75vh] overflow-hidden bg-[#f7f7f5]">
      <style>{`
        @keyframes order-card-enter {
          from { opacity: 0; transform: translateY(16px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes order-icon-enter {
          from { opacity: 0; transform: scale(.75); }
          to { opacity: 1; transform: scale(1); }
        }
        @media (prefers-reduced-motion: no-preference) {
          .order-card-enter { animation: order-card-enter .5s ease-out both; }
          .order-icon-enter { animation: order-icon-enter .45s ease-out .15s both; }
        }
      `}</style>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-40 -top-40 h-96 w-96 rounded-full bg-white blur-3xl"
      />
      <div className="relative mx-auto max-w-[600px] px-4 py-12 sm:px-6 md:py-20">
        <Card className="order-card-enter overflow-hidden rounded-[32px] border-neutral-200/80 bg-white p-6 shadow-[0_20px_70px_-30px_rgba(0,0,0,0.18)] sm:p-10">
          <div
            role={isError ? "alert" : "status"}
            className="flex flex-col items-center text-center"
          >
            <div
              className={`order-icon-enter flex h-24 w-24 items-center justify-center rounded-full ${ringClass}`}
            >
              <div
                className={`flex h-[68px] w-[68px] items-center justify-center rounded-full shadow-sm ${iconClass}`}
              >
                <Icon size={32} strokeWidth={1.8} aria-hidden="true" />
              </div>
            </div>
            {orderId !== null && (
              <span className="mt-6 text-[11px] font-semibold uppercase tracking-[0.2em] text-neutral-500">
                Поръчка #{orderId}
              </span>
            )}
            <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-neutral-950 sm:text-4xl">
              {heading}
            </h1>
            <p className="mt-4 max-w-sm text-sm leading-7 text-neutral-500">
              {description}
            </p>
          </div>

          {order && (
            <>
              {!cancelled && (
                <div className="my-8 border-y border-neutral-100 py-7">
                  <OrderProgress order={order} />
                </div>
              )}
              <dl className="mt-6 space-y-3 rounded-2xl border border-neutral-100 bg-[#f8f8f7] p-5 text-sm">
                <div className="flex justify-between gap-4">
                  <dt className="text-neutral-600">Общо</dt>
                  <dd className="text-right font-semibold">
                    {formatPrice(order.totalCents, "EUR")}
                  </dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-neutral-600">Плащане</dt>
                  <dd className="text-right font-semibold">
                    {PAYMENT_LABELS[order.paymentStatus]}
                  </dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-neutral-600">Имейл</dt>
                  <dd className="text-right font-semibold">
                    {order.emailConfirmed ? "Потвърден" : "Непотвърден"}
                  </dd>
                </div>
              </dl>
              {!order.emailConfirmed &&
                !cancelled &&
                order.status !== "completed" && (
                  <p className="mt-4 text-sm leading-6 text-neutral-600">
                    Провери имейла си, включително папка „Спам“, за линка за
                    потвърждение.
                  </p>
                )}
            </>
          )}

          {action && (
            <Button
              onClick={action.onClick}
              className="mt-8 h-14 w-full rounded-xl bg-neutral-950 text-sm font-semibold text-white hover:bg-neutral-800"
            >
              {action.label}
            </Button>
          )}
          {statusLink && (
            <Button
              asChild
              variant="outline"
              className="mt-5 h-12 w-full rounded-xl"
            >
              <Link to={statusLink}>Провери състоянието на поръчката</Link>
            </Button>
          )}
          <Button
            asChild
            variant={action || statusLink ? "outline" : "default"}
            className="group mt-5 h-14 w-full rounded-xl text-sm font-semibold"
          >
            <Link to="/">
              {isError ? "Към началната страница" : "Продължи пазаруването"}
              <ArrowRight
                size={17}
                className="ml-2 transition-transform group-hover:translate-x-1 motion-reduce:transition-none"
                aria-hidden="true"
              />
            </Link>
          </Button>
          {!isError && (
            <p className="mt-6 text-center text-xs text-neutral-400">
              Благодарим, че избрахте TURITECH.
            </p>
          )}
        </Card>
      </div>
    </main>
  );
}
