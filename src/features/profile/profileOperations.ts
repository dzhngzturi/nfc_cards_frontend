export type ProfileOperation = "save" | "avatar-upload" | "avatar-remove" | "cover-upload" | "cover-remove";
export type ActiveProfileOperation = { kind: ProfileOperation; controller: AbortController };

// Synchronous gate: React's disabled state is not enough to stop double
// clicks or competing operations before the next render.
export function createProfileOperationGate() {
  let active: ActiveProfileOperation | null = null;
  return {
    begin(kind: ProfileOperation): ActiveProfileOperation | null {
      if (active) return null;
      active = { kind, controller: new AbortController() };
      return active;
    },
    isBusy(): boolean {
      return active !== null;
    },
    isCurrent(operation: ActiveProfileOperation): boolean {
      return active === operation && !operation.controller.signal.aborted;
    },
    finish(operation: ActiveProfileOperation): boolean {
      if (active !== operation) return false;
      active = null;
      return true;
    },
    cancel(): void {
      active?.controller.abort();
      active = null;
    },
  };
}
