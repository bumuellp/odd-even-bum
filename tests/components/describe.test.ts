import { describe, expect, it } from "vitest";
import { describeResult, describeTimestep } from "../../src/components/describe";

describe("describeTimestep", () => {
    const l = [
        { a: 0, b: 1, dir: "asc" as const },
        { a: 2, b: 3, dir: "desc" as const },
    ];

    it("lists comparators with direction", () => {
        expect(describeTimestep(l)).toBe("0–1 ascending; 2–3 descending");
    });

    it("adds whether each comparator swapped", () => {
        expect(describeTimestep(l, [true, false])).toBe("0–1 ascending, swapped; 2–3 descending, kept");
    });

    it("names empty timesteps", () => {
        expect(describeTimestep([])).toBe("no comparators");
    });
});

describe("describeResult", () => {
    it("reports missing values, sorted and not sorted", () => {
        expect(describeResult(1, null)).toBe("1 start value missing");
        expect(describeResult(3, null)).toBe("3 start values missing");
        expect(describeResult(0, [1, 2])).toBe("sorted");
        expect(describeResult(0, [2, 1])).toBe("not sorted");
    });
});
