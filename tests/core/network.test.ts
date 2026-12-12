import { describe, expect, it } from "vitest";
import {
    applyComparator,
    admitComparator,
    clampStep,
    comparatorError,
    comparisonLowerBound,
    completeValues,
    depth,
    isCanonicalLayer,
    isSorted,
    MAX_LAYERS,
    placeComparator,
    removeComparatorAt,
    resizeLayers,
    size,
    sortLayer,
    validateNetwork,
} from "../../src/core/network";
import type { Network } from "../../src/core/types";

const net: Network = {
    n: 4,
    layers: [
        [
            { a: 0, b: 1, dir: "asc" },
            { a: 2, b: 3, dir: "asc" },
        ],
        [],
        [{ a: 1, b: 2, dir: "asc" }],
    ],
};

describe("metrics", () => {
    it("counts non-empty layers as depth and all comparators as size", () => {
        expect(depth(net)).toBe(2);
        expect(size(net)).toBe(3);
    });

    it("computes ceil(log2 n!)", () => {
        expect([1, 2, 3, 4, 5, 8].map(comparisonLowerBound)).toEqual([0, 1, 3, 5, 7, 16]);
    });
});

describe("validateNetwork", () => {
    it("accepts a valid network", () => {
        expect(validateNetwork(net)).toEqual([]);
    });

    it("reports a channel used twice in a timestep", () => {
        const bad: Network = {
            n: 3,
            layers: [
                [
                    { a: 0, b: 1, dir: "asc" },
                    { a: 1, b: 2, dir: "asc" },
                ],
            ],
        };
        expect(validateNetwork(bad)).toEqual([
            "timestep 0: comparator 1-2 reuses channel 1, already compared in this timestep",
        ]);
    });

    it("reports layers that are not in canonical order", () => {
        const unordered: Network = {
            n: 4,
            layers: [
                [
                    { a: 2, b: 3, dir: "asc" },
                    { a: 0, b: 1, dir: "asc" },
                ],
            ],
        };
        expect(validateNetwork(unordered)).toEqual([
            "timestep 0: comparators are not ordered by upper channel (see sortLayer)",
        ]);
        expect(isCanonicalLayer(unordered.layers[0] ?? [])).toBe(false);
    });

    it("reports comparators outside the channels", () => {
        expect(validateNetwork({ n: 2, layers: [[{ a: 0, b: 5, dir: "asc" }]] })).toHaveLength(1);
    });
});

describe("comparatorError", () => {
    it("accepts a < b inside the channels", () => {
        expect(comparatorError({ a: 0, b: 3, dir: "desc" }, 4)).toBeNull();
    });

    it.each([
        { a: 2, b: 1, reason: "must list the upper channel first (a < b)" },
        { a: 1, b: 1, reason: "connects a channel to itself" },
        { a: -1, b: 1, reason: "uses a channel outside 0..3" },
        { a: 0, b: 4, reason: "uses a channel outside 0..3" },
        { a: 0.5, b: 2, reason: "needs whole channel numbers" },
    ])("rejects $a-$b on 4 channels: $reason", ({ a, b, reason }) => {
        expect(comparatorError({ a, b, dir: "asc" }, 4)).toBe(`comparator ${a}-${b} ${reason}`);
    });
});

describe("admitComparator", () => {
    it("marks channels busy and reports conflicts and invalid comparators", () => {
        const busy = new Set<number>();
        expect(admitComparator({ a: 0, b: 1, dir: "asc" }, 4, busy)).toBeNull();
        expect([...busy]).toEqual([0, 1]);
        expect(admitComparator({ a: 1, b: 2, dir: "asc" }, 4, busy)?.kind).toBe("conflict");
        expect(admitComparator({ a: 2, b: 9, dir: "asc" }, 4, busy)?.kind).toBe("invalid");
        expect([...busy]).toEqual([0, 1]);
    });
});

describe("editing", () => {
    it("replaces comparators sharing a channel and reports them", () => {
        const { network, replaced } = placeComparator(net, 0, { a: 1, b: 2, dir: "asc" });
        expect(replaced).toEqual(net.layers[0]);
        expect(network.layers[0]).toEqual([{ a: 1, b: 2, dir: "asc" }]);
        expect(validateNetwork(network)).toEqual([]);
    });

    it("adds to a timestep without conflicts", () => {
        const { network, replaced } = placeComparator(net, 1, { a: 0, b: 3, dir: "asc" });
        expect(replaced).toEqual([]);
        expect(network.layers[1]).toEqual([{ a: 0, b: 3, dir: "asc" }]);
    });

    it("changes nothing when the same comparator is placed again", () => {
        const { network, replaced } = placeComparator(net, 0, { a: 0, b: 1, dir: "asc" });
        expect(replaced).toEqual([]);
        expect(network).toEqual(net);
    });

    it("rejects invalid comparators and timesteps", () => {
        expect(() => placeComparator(net, 0, { a: 2, b: 0, dir: "asc" })).toThrow(RangeError);
        expect(() => placeComparator(net, 3, { a: 0, b: 1, dir: "asc" })).toThrow(RangeError);
        expect(() => placeComparator(net, 0.5, { a: 0, b: 1, dir: "asc" })).toThrow(RangeError);
        expect(() => removeComparatorAt(net, -1, 0)).toThrow(RangeError);
    });

    it("removes the comparator on a channel", () => {
        expect(removeComparatorAt(net, 0, 3).layers[0]).toEqual([{ a: 0, b: 1, dir: "asc" }]);
    });

    it.each([-1, 1.5, MAX_LAYERS + 1])("rejects %s timesteps", (t) => {
        expect(() => resizeLayers(net, t)).toThrow(RangeError);
    });

    it("pads or cuts timesteps and reports dropped comparators", () => {
        expect(resizeLayers(net, 5).network.layers).toHaveLength(5);
        const cut = resizeLayers(net, 1);
        expect(cut.network.layers).toHaveLength(1);
        expect(cut.dropped).toBe(1);
    });
});

describe("applyComparator", () => {
    it("puts the minimum on the upper channel for asc and the maximum for desc", () => {
        const values = [5, 2];
        expect(applyComparator(values, { a: 0, b: 1, dir: "asc" })).toBe(true);
        expect(values).toEqual([2, 5]);
        expect(applyComparator(values, { a: 0, b: 1, dir: "asc" })).toBe(false);
        expect(applyComparator(values, { a: 0, b: 1, dir: "desc" })).toBe(true);
        expect(values).toEqual([5, 2]);
    });

    it("isSorted accepts equal neighbours", () => {
        expect(isSorted([1, 1, 2])).toBe(true);
        expect(isSorted([2, 1])).toBe(false);
    });
});

describe("helpers", () => {
    it("clamps steps to 0..timesteps", () => {
        expect([-3, 0, 2, 3, 9, 1.7, Number.NaN].map((s) => clampStep(net, s))).toEqual([0, 0, 2, 3, 3, 1, 0]);
    });

    it("returns start values only when all are present", () => {
        expect(completeValues([3, 0, 1])).toEqual([3, 0, 1]);
        expect(completeValues([3, null, 1])).toBeNull();
    });

    it("orders a layer by upper channel without modifying it", () => {
        const l = [
            { a: 2, b: 3, dir: "asc" as const },
            { a: 0, b: 1, dir: "asc" as const },
        ];
        expect(sortLayer(l).map((c) => c.a)).toEqual([0, 2]);
        expect(l[0]?.a).toBe(2);
    });
});
