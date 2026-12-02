import { useRef, useState } from "react";

type Request = { description: string; run: () => void | Promise<void>; danger: boolean };

export function useConfirmation() {
  const [pending, setPending] = useState<Request | null>(null);
  const [loading, setLoading] = useState(false);
  const running = useRef(false);
  function request(description: string, run: Request["run"], danger = false) {
    if (!running.current) setPending({ description, run, danger });
  }
  async function confirm() {
    if (!pending || running.current) return;
    running.current = true;
    setLoading(true);
    try {
      await pending.run();
    } finally {
      running.current = false;
      setLoading(false);
      setPending(null);
    }
  }
  return {
    request, modalProps: {
      open: pending !== null, description: pending?.description,
      danger: pending?.danger, loading,
      onClose: () => { if (!running.current) setPending(null); },
      onConfirm: () => { void confirm(); },
    }
  };
}
