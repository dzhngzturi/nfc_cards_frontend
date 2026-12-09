import { Link } from "react-router-dom";
import {
  Mail,
  Check,
  AlertCircle,
  ArrowRight,
  Package,
  MailCheck,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

type OrderStatus = "pending" | "confirmed" | "error";

type OrderStatusCardProps = {
  status: OrderStatus;
  orderId?: number | string | null;
  error?: string | null;
};

const statusConfig = {
  pending: {
    icon: Mail,
    iconClass: "bg-neutral-900 text-white",
    ringClass: "bg-neutral-100",
    heading: "Благодарим за доверието!",
    description:
      "Вашата поръчка е успешно приета. Остава само една последна стъпка.",
    buttonText: "Продължи пазаруването",
  },
  confirmed: {
    icon: Check,
    iconClass: "bg-emerald-600 text-white",
    ringClass: "bg-emerald-50",
    heading: "Всичко е готово!",
    description: "Вашата поръчка е успешно потвърдена.",
    buttonText: "Продължи пазаруването",
  },
  error: {
    icon: AlertCircle,
    iconClass: "bg-red-600 text-white",
    ringClass: "bg-red-50",
    heading: "Възникна проблем",
    description: "Линкът е невалиден, изтекъл или вече използван.",
    buttonText: "Към началната страница",
  },
} as const;

function OrderProgress({ confirmed }: { confirmed: boolean }) {
  const steps = [
    {
      label: "Приета",
      completed: true,
      active: false,
    },
    {
      label: confirmed ? "Потвърдена" : "Потвърждение",
      completed: confirmed,
      active: !confirmed,
    },
    {
      label: "Обработка",
      completed: false,
      active: false,
    },
  ];

  return (
    <ol aria-label="Етапи на поръчката" className="relative grid grid-cols-3">
      <div
        aria-hidden="true"
        className="absolute left-[16.66%] right-[16.66%] top-4 h-px bg-neutral-200"
      />

      <div
        aria-hidden="true"
        className={`absolute left-[16.66%] top-4 h-px w-1/3 ${
          confirmed ? "bg-emerald-600" : "bg-neutral-900"
        }`}
      />

      {steps.map((step, index) => (
        <li
          key={index}
          aria-current={step.active ? "step" : undefined}
          className="relative flex flex-col items-center gap-3"
        >
          <div
            className={`flex h-8 w-8 items-center justify-center rounded-full border-2 text-xs font-semibold transition-colors ${
              step.completed
                ? confirmed
                  ? "border-emerald-600 bg-emerald-600 text-white"
                  : "border-neutral-900 bg-neutral-900 text-white"
                : step.active
                  ? "border-neutral-900 bg-white text-neutral-900"
                  : "border-neutral-200 bg-neutral-100 text-neutral-400"
            }`}
          >
            {step.completed ? (
              <Check size={16} aria-hidden="true" />
            ) : step.active ? (
              <span className="h-2 w-2 rounded-full bg-neutral-900" />
            ) : (
              index + 1
            )}
          </div>

          <span
            className={`text-center text-[10px] sm:text-xs ${
              step.completed || step.active
                ? "font-semibold text-neutral-900"
                : "text-neutral-400"
            }`}
          >
            {step.label}
          </span>
        </li>
      ))}
    </ol>
  );
}

export default function OrderStatusCard({
  status,
  orderId,
  error,
}: OrderStatusCardProps) {
  const config = statusConfig[status];
  const Icon = config.icon;

  const isPending = status === "pending";
  const isConfirmed = status === "confirmed";
  const isError = status === "error";

  const NextIcon = isPending ? MailCheck : Package;

  return (
    <main className="relative min-h-[75vh] overflow-hidden bg-[#f7f7f5]">
      <style>{`
        @keyframes order-card-enter {
          from {
            opacity: 0;
            transform: translateY(16px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes order-icon-enter {
          from {
            opacity: 0;
            transform: scale(.75);
          }
          to {
            opacity: 1;
            transform: scale(1);
          }
        }

        @media (prefers-reduced-motion: no-preference) {
          .order-card-enter {
            animation: order-card-enter .5s ease-out both;
          }

          .order-icon-enter {
            animation: order-icon-enter .45s ease-out .15s both;
          }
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
              className={`order-icon-enter flex h-24 w-24 items-center justify-center rounded-full ${config.ringClass}`}
            >
              <div
                className={`flex h-[68px] w-[68px] items-center justify-center rounded-full shadow-sm ${config.iconClass}`}
              >
                <Icon size={32} strokeWidth={1.8} aria-hidden="true" />
              </div>
            </div>

            {!isError && orderId != null && (
              <span className="mt-6 text-[11px] font-semibold uppercase tracking-[0.2em] text-neutral-500">
                Поръчка #{orderId}
              </span>
            )}

            <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-neutral-950 sm:text-4xl">
              {config.heading}
            </h1>

            <p className="mt-4 max-w-sm text-sm leading-7 text-neutral-500">
              {isError ? error || config.description : config.description}
            </p>
          </div>

          {!isError && (
            <>
              <div className="my-8 border-y border-neutral-100 py-7">
                <OrderProgress confirmed={isConfirmed} />
              </div>

              <div className="rounded-2xl border border-neutral-100 bg-[#f8f8f7] p-5">
                <div className="flex items-start gap-4">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-neutral-200 bg-white">
                    <NextIcon
                      size={21}
                      className="text-neutral-800"
                      aria-hidden="true"
                    />
                  </div>

                  <div>
                    <h2 className="text-sm font-bold text-neutral-900">
                      {isPending ? "Проверете имейла си" : "Какво следва?"}
                    </h2>

                    <p className="mt-2 text-sm leading-6 text-neutral-500">
                      {isPending
                        ? "Отворете получения линк, за да потвърдите вашата поръчка."
                        : "Нашият екип ще обработи вашата поръчка и ще се свърже с вас при необходимост."}
                    </p>

                    {isPending && (
                      <p className="mt-3 text-xs leading-5 text-neutral-400">
                        Не намирате имейла? Проверете папка „Спам“.
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </>
          )}

          <Button
            asChild
            className="group mt-8 h-14 w-full rounded-xl bg-neutral-950 text-sm font-semibold text-white transition-colors hover:bg-neutral-800"
          >
            <Link to="/">
              {config.buttonText}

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
