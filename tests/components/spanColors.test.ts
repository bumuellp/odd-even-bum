import { describe, expect, it } from "vitest";
import { SPAN_COLORS, spanGroup, spanGroupsIn, STEP_HIGHLIGHT } from "../../src/components/spanColors";
import type { Network } from "../../src/core/types";
import { contrast, minDistance, VISIONS } from "../support/colorVision";

const c = (a: number, b: number) => ({ a, b, dir: "asc" as const });

describe("spanGroup", () => {
    it("groups spans by powers of two", () => {
        expect([1, 2, 3, 4, 7, 8, 15, 16, 31].map((span) => spanGroup(c(0, span)).index)).toEqual([
            0, 1, 1, 2, 2, 3, 3, 4, 4,
        ]);
    });

    it("gives every power-of-two span up to 16 its own colour", () => {
        const colors = [1, 2, 4, 8, 16].map((span) => spanGroup(c(0, span)).color);
        expect(new Set(colors).size).toBe(5);
    });

    it("depends only on the span, not on position or direction", () => {
        expect(spanGroup(c(5, 7))).toEqual(spanGroup({ a: 20, b: 22, dir: "desc" }));
    });

    it("labels the groups", () => {
        expect([1, 2, 4, 8, 16].map((span) => spanGroup(c(0, span)).label)).toEqual([
            "span 1",
            "span 2–3",
            "span 4–7",
            "span 8–15",
            "span 16+",
        ]);
        expect(SPAN_COLORS).toHaveLength(5);
    });
});

describe("spanGroupsIn", () => {
    it("lists the groups present, in span order", () => {
        const net: Network = { n: 8, layers: [[c(0, 4), c(1, 2)], [], [c(3, 4)]] };
        expect(spanGroupsIn(net).map((g) => g.label)).toEqual(["span 1", "span 4–7"]);
    });

    it("is empty for a network without comparators", () => {
        expect(spanGroupsIn({ n: 3, layers: [[]] })).toEqual([]);
    });
});

describe("SPAN_COLORS", () => {
    it.each(SPAN_COLORS)("%s has at least 3:1 contrast on white and on the step highlight", (color) => {
        expect(contrast(color)).toBeGreaterThanOrEqual(3);
        expect(contrast(color, STEP_HIGHLIGHT.fill, STEP_HIGHLIGHT.opacity)).toBeGreaterThanOrEqual(3);
    });

    it.each(VISIONS)("stay clearly apart with %s vision (ΔE ≥ 20)", (vision) => {
        expect(minDistance(SPAN_COLORS, vision)).toBeGreaterThanOrEqual(20);
    });

    it("rejects the previous palette, whose blue and violet merge under deuteranopia", () => {
        expect(minDistance(["#1d4ed8", "#6d28d9"], "deuteranopia")).toBeLessThan(5);
    });
});
