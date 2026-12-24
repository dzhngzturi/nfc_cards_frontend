import { describe, it, expect } from "vitest";
import { createExclusiveOperation } from "../src/features/collections/exclusiveOperation";

describe("exclusive administrative operation", () => {
  it("blocks writes before mount", () => {
    const gate = createExclusiveOperation();
    expect(gate.begin()).toBe(false);
    expect(gate.isRunning()).toBe(false);
  });
  it("accepts a mounted write", () => {
    const gate = createExclusiveOperation();
    gate.mount();
    expect(gate.begin()).toBe(true);
    expect(gate.isRunning()).toBe(true);
  });
  it("blocks a second synchronous submission", () => {
    const gate = createExclusiveOperation();
    gate.mount();
    gate.begin();
    expect(gate.begin()).toBe(false);
  });
  it("allows another operation after settlement", () => {
    const gate = createExclusiveOperation();
    gate.mount();
    gate.begin();
    gate.finish();
    expect(gate.isRunning()).toBe(false);
    expect(gate.begin()).toBe(true);
  });
  it("marks the component unmounted without cancelling the server write", () => {
    const gate = createExclusiveOperation();
    gate.mount();
    gate.begin();
    gate.unmount();
    expect(gate.isMounted()).toBe(false);
    expect(gate.isRunning()).toBe(true);
    expect(gate.begin()).toBe(false);
  });
  it("preserves a running lock through a lifecycle remount", () => {
    const gate = createExclusiveOperation();
    gate.mount();
    gate.begin();
    gate.unmount();
    gate.mount();
    expect(gate.begin()).toBe(false);
    gate.finish();
    expect(gate.begin()).toBe(true);
  });
  it("blocks unmounted operations even after settlement", () => {
    const gate = createExclusiveOperation();
    gate.mount();
    gate.begin();
    gate.unmount();
    gate.finish();
    expect(gate.begin()).toBe(false);
  });
  it("keeps operation locks independent", () => {
    const a = createExclusiveOperation(), b = createExclusiveOperation();
    a.mount(); b.mount();
    expect(a.begin()).toBe(true);
    expect(b.begin()).toBe(true);
    a.finish();
    expect(b.isRunning()).toBe(true);
  });
  it("handles release without a running operation", () => {
    const gate = createExclusiveOperation();
    gate.mount();
    gate.finish();
    gate.finish();
    expect(gate.begin()).toBe(true);
  });
});
