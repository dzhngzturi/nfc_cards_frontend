/** A synchronous lock for writes. Unmounting never cancels a server-side write. */
export function createExclusiveOperation() {
  let mounted = false;
  let running = false;
  return {
    mount() { mounted = true; },
    unmount() { mounted = false; },
    begin() {
      if (!mounted || running) return false;
      running = true;
      return true;
    },
    finish() { running = false; },
    isMounted: () => mounted,
    isRunning: () => running,
  };
}
