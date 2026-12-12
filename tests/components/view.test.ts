import { describe, expect, it } from "vitest";
import { spanGroup } from "../../src/components/spanColors";
import { buildView } from "../../src/components/view";
import type { Network } from "../../src/core/types";
import type { VizState } from "../../src/core/url";

/** 3 channels: 0-1, then 1-2, then 0-1. */
const net: Network = {
    n: 3,
    layers: [[{ a: 0, b: 1, dir: "asc" }], [{ a: 1, b: 2, dir: "asc" }], [{ a: 0, b: 1, dir: "asc" }]],
};
const at = (step: number, values: (number | null)[] = [3, 1, 2]): VizState => ({ network: net, values, step });
const states = (state: VizState) => buildView(state).comparators.map((l) => l.map((c) => c.state));

describe("buildView", () => {
    it("shows value columns up to the current step", () => {
        expect(buildView(at(0)).columns.map((c) => c.values)).toEqual([[3, 1, 2]]);
        expect(buildView(at(2)).columns.map((c) => c.values)).toEqual([
            [3, 1, 2],
            [1, 3, 2],
            [1, 2, 3],
        ]);
        expect(buildView(at(3)).columns.map((c) => c.isOutput)).toEqual([false, false, false, true]);
    });

    it("marks comparators as future, swapped or kept", () => {
        expect(states(at(0))).toEqual([["future"], ["future"], ["future"]]);
        expect(states(at(2))).toEqual([["swapped"], ["swapped"], ["future"]]);
        expect(states(at(3))).toEqual([["swapped"], ["swapped"], ["kept"]]);
    });

    it("shows the verdict only at the last step", () => {
        expect(buildView(at(2)).showVerdict).toBe(false);
        const end = buildView(at(3));
        expect(end.showVerdict).toBe(true);
        expect(end.sorted).toBe(true);
        expect(end.resultText).toBe("sorted");
        expect(buildView(at(1, [3, 2, 1])).current).toEqual([2, 3, 1]);
    });

    it("reports an unsorted output", () => {
        const view = buildView({ network: { n: 2, layers: [[]] }, values: [2, 1], step: 1 });
        expect(view.sorted).toBe(false);
        expect(view.showVerdict).toBe(true);
        expect(view.resultText).toBe("not sorted");
    });

    it("with start values missing, shows only the start column and unknown outcomes", () => {
        const view = buildView(at(2, [3, null, 2]));
        expect(view.columns).toEqual([{ t: 0, values: [3, null, 2], isOutput: false }]);
        expect(view.comparators.map((l) => l.map((c) => c.state))).toEqual([["applied"], ["applied"], ["future"]]);
        expect(view.current).toBeNull();
        expect(view.output).toBeNull();
        expect(view.showVerdict).toBe(false);
        expect(view.resultText).toBe("1 start value missing");
    });

    it("colours every comparator by its span", () => {
        const wide: Network = {
            n: 5,
            layers: [
                [
                    { a: 0, b: 4, dir: "desc" },
                    { a: 1, b: 2, dir: "asc" },
                ],
                [{ a: 2, b: 3, dir: "asc" }],
            ],
        };
        const view = buildView({ network: wide, values: [1, 2, 3, 4, 5], step: 1 });
        expect(view.comparators.map((l) => l.map((c) => c.color))).toEqual(
            wide.layers.map((l) => l.map((c) => spanGroup(c).color)),
        );
    });

    it("describes timesteps, naming outcomes only once they are known", () => {
        expect(buildView(at(2)).timesteps).toEqual([
            "applied: 0–1 ascending, swapped",
            "applied: 1–2 ascending, swapped",
            "not applied yet: 0–1 ascending",
        ]);
        expect(buildView(at(3)).timesteps[2]).toBe("applied: 0–1 ascending, kept");
        expect(buildView(at(2, [3, null, 2])).timesteps).toEqual([
            "applied: 0–1 ascending",
            "applied: 1–2 ascending",
            "not applied yet: 0–1 ascending",
        ]);
    });
});
