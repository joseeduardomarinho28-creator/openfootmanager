import { describe, expect, it } from "vitest";

import { passAccuracyPct } from "./PostMatchHelpers";

describe("passAccuracyPct", (): void => {
  /**
   * Given a team that completed 300 passes and had 100 intercepted
   * When the accuracy is worked out
   * Then it is the completed share of all attempts, as a whole percentage
   */
  it("is the share of passes that were completed", (): void => {
    expect(passAccuracyPct({ passes_completed: 300, passes_intercepted: 100 })).toBe(75);
  });

  /**
   * Given 2 completed passes and 1 intercepted
   * When the accuracy is worked out
   * Then it rounds to the nearest whole percentage
   */
  it("rounds to a whole percentage", (): void => {
    expect(passAccuracyPct({ passes_completed: 2, passes_intercepted: 1 })).toBe(67);
  });

  /**
   * Given a team that attempted no passes
   * When the accuracy is worked out
   * Then there is none to show, instead of a misleading 0%
   */
  it("is null when no pass was attempted", (): void => {
    expect(passAccuracyPct({ passes_completed: 0, passes_intercepted: 0 })).toBeNull();
  });
});
