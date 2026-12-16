
import { useRef, useState } from "react";

type ConfirmationOptions = {
  title?: string;
  confirmText?: string;
  cancelText?: string;
};

type Request = ConfirmationOptions & {
  description: string;
  run: () => void | Promise<void>;
  danger: boolean;
};

export function useConfirmation() {
  const [pending, setPending] = useState<Request | null>(null);
  const [loading, setLoading] = useState(false);
  const running = useRef(false);

  function request(
    description: string,
    run: Request["run"],
    danger = false,
    options: ConfirmationOptions = {},
  ) {
    if (!running.current) {
      setPending({
        ...options,
        description,
        run,
        danger,
      });
    }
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
    request,
    modalProps: {
      open: pending !== null,
      title: pending?.title,
      description: pending?.description,
      confirmText: pending?.confirmText,
      cancelText: pending?.cancelText,
      danger: pending?.danger,
      loading,
      onClose: () => {
        if (!running.current) setPending(null);
      },
      onConfirm: () => {
        void confirm();
      },
    },
  };
}
