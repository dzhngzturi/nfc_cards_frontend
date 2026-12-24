import { useEffect, useRef, useState } from "react";

// One catalog mutation at a time, including the refresh that follows it.
// A ref prevents double clicks before React has rendered the disabled state.
export function useCatalogOperation() {
  const running = useRef(false);
  const mounted = useRef(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  function begin() {
    if (!mounted.current || running.current) return false;
    running.current = true;
    setBusy(true);
    return true;
  }
  function finish() {
    running.current = false;
    if (mounted.current) setBusy(false);
  }
  return { busy, begin, finish, isMounted: () => mounted.current, isRunning: () => running.current };
}
