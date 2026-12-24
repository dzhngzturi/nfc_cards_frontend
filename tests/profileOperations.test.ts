import { describe, expect, it } from "vitest";
import { createProfileOperationGate } from "../src/features/profile/profileOperations";

describe("exclusive profile operations", () => {
  it.each(["save", "avatar-upload", "cover-upload", "avatar-remove", "cover-remove"] as const)("locks competing operations while %s is active", (kind) => {
    const gate = createProfileOperationGate();
    const task = gate.begin(kind)!;
    expect(gate.isBusy()).toBe(true);
    expect(gate.isCurrent(task)).toBe(true);
    expect(gate.begin("save")).toBeNull();
    expect(gate.begin("avatar-upload")).toBeNull();
    expect(gate.begin("cover-remove")).toBeNull();
  });
  it("unlocks on finish and rejects a stale finish from a previous operation", () => {
    const gate = createProfileOperationGate();
    const first = gate.begin("save")!;
    expect(gate.finish(first)).toBe(true);
    expect(gate.isBusy()).toBe(false);
    const second = gate.begin("cover-upload")!;
    expect(gate.finish(first)).toBe(false);
    expect(gate.isCurrent(second)).toBe(true);
  });
  it("aborts an active request when leaving the profile", () => {
    const gate = createProfileOperationGate();
    const task = gate.begin("avatar-upload")!;
    gate.cancel();
    expect(task.controller.signal.aborted).toBe(true);
    expect(gate.isCurrent(task)).toBe(false);
    expect(gate.finish(task)).toBe(false);
    expect(gate.isBusy()).toBe(false);
  });
  it("keeps separate editor instances independent", () => {
    const first = createProfileOperationGate(), second = createProfileOperationGate();
    first.begin("save");
    expect(second.begin("cover-remove")).not.toBeNull();
  });
});
