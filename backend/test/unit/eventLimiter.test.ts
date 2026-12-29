import { describe, it, expect, vi } from "vitest";
import { createEventLimiter } from "../../src/utils/eventLimiter";

describe("createEventLimiter", () => {
  it("should allow events within the limit", () => {
    const limiter = createEventLimiter(3, 10_000);

    expect(limiter()).toBe(true);
    expect(limiter()).toBe(true);
    expect(limiter()).toBe(true);
  });

  it("should reject events after reaching the limit", () => {
    const limiter = createEventLimiter(3, 10_000);

    limiter();
    limiter();
    limiter();

    expect(limiter()).toBe(false);
  });

  it("should reset the counter after the time window", () => {
    vi.useFakeTimers();

    const limiter = createEventLimiter(2, 5000);

    expect(limiter()).toBe(true);
    expect(limiter()).toBe(true);
    expect(limiter()).toBe(false);

    vi.advanceTimersByTime(5000);

    expect(limiter()).toBe(true);
  });
});
