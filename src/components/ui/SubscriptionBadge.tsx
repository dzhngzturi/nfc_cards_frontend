import {
  STATUS_META,
  type DisplaySubscriptionStatus,
} from "../../utils/subscription";

export default function SubscriptionBadge({
  status,
}: {
  status: DisplaySubscriptionStatus;
}) {
  const meta = STATUS_META[status];
  return (
    <span
      className={`rounded-full px-3 py-1.5 text-xs font-semibold ${meta.className}`}
    >
      {meta.label}
    </span>
  );
}
