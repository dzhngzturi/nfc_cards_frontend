import { useLayoutEffect, useRef, useState } from "react";
import { createExclusiveOperation } from "../features/collections/exclusiveOperation";

/** Blocks overlapping writes, including double clicks before a disabled render. */
export function useExclusiveOperation() {
  const gate = useRef(createExclusiveOperation());
  const [busy, setBusy] = useState(false);
  useLayoutEffect(() => {
    const current = gate.current;
    current.mount();
    return () => current.unmount();
  }, []);

  function begin() {
    if (!gate.current.begin()) return false;
    setBusy(true);
    return true;
  }
  function finish() {
    gate.current.finish();
    if (gate.current.isMounted()) setBusy(false);
  }
  return {
    busy, begin, finish,
    isMounted: () => gate.current.isMounted(),
    isRunning: () => gate.current.isRunning(),
  };
}
