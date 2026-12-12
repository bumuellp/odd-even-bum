import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { layoutLayer, networkGeometry, type Spacing } from "../../src/core/layout";
import type { Network } from "../../src/core/types";
import { arbitraryNetwork } from "../support/reference";

describe("layoutLayer", () => {
    it("keeps an empty layer one column wide", () => {
        expect(layoutLayer([])).toEqual({ columns: [], width: 1 });
    });

    it("shares a column between comparators that do not overlap", () => {
        const l = [
            { a: 0, b: 1, dir: "asc" as const },
            { a: 2, b: 3, dir: "asc" as const },
        ];
        expect(layoutLayer(l)).toEqual({ columns: [0, 0], width: 1 });
    });

    it("puts overlapping comparators side by side", () => {
        const l = [
            { a: 0, b: 2, dir: "asc" as const },
            { a: 1, b: 3, dir: "asc" as const },
        ];
        expect(layoutLayer(l)).toEqual({ columns: [0, 1], width: 2 });
    });

    it("never overlaps comparators in a column and uses the minimum width", () => {
        fc.assert(
            fc.property(arbitraryNetwork({ maxN: 16 }), (net) => {
                for (const l of net.layers) {
                    const { columns, width } = layoutLayer(l);
                    for (let i = 0; i < l.length; i++) {
                        for (let j = i + 1; j < l.length; j++) {
                            const [p, q] = [l[i]!, l[j]!];
                            const overlap = p.a <= q.b && q.a <= p.b;
                            if (overlap) {
                                expect(columns[i]).not.toBe(columns[j]);
                            }
                        }
                    }
                    // Minimum width equals the largest number of comparators spanning one point.
                    let maxSpan = l.length > 0 ? 1 : 0;
                    for (let y = 0; y < net.n; y++) {
                        maxSpan = Math.max(maxSpan, l.filter((c) => c.a <= y && y <= c.b).length);
                    }
                    expect(width).toBe(Math.max(1, maxSpan));
                }
            }),
        );
    });
});

describe("networkGeometry", () => {
    const spacing: Spacing = {
        row: 10,
        column: 4,
        gap: 6,
        marker: 1,
        digit: 2,
        labelInset: 3,
        valueLift: 2,
        margin: { top: 1, right: 2, bottom: 3, left: 5 },
    };
    const net: Network = { n: 3, layers: [[{ a: 0, b: 2, dir: "asc" }], []] };

    it("places wires, timesteps, boundaries and labels from the spacing", () => {
        const g = networkGeometry(net, spacing);
        // gap = max(6, 0 digits * 2 + 2 * (1 + 3)) = 8; wire 5..(5 + 8 + 4 + 8 + 4 + 8) = 37
        expect(g.gap).toBe(8);
        expect([g.wireStart, g.wireEnd, g.width, g.labelX]).toEqual([5, 37, 39, 2]);
        expect(g.height).toBe(1 + 2 * 10 + 3);
        expect(g.channelY(2)).toBe(21);
        expect(g.layerBox(0)).toEqual({ x: 13, width: 4 });
        expect(g.layerBox(1)).toEqual({ x: 25, width: 4 });
        expect(g.comparatorX(0, 0)).toBe(15);
        expect([0, 1, 2].map((t) => g.boundaryX(t))).toEqual([9, 21, 33]);
        expect(g.highlight(1)).toEqual({ x: 21, y: -4, width: 12, height: 30 });
        expect(g.valueAt(2, 1)).toEqual({ x: 33, y: 9 });
        expect(g.verdict).toEqual({ x: 33, y: -6 });
    });

    it("widens the gap for long values so labels clear the markers", () => {
        const g = networkGeometry(net, spacing, 10);
        expect(g.gap).toBe(10 * 2 + 2 * (1 + 3));
        // Half a label fits between a boundary and the neighbouring marker.
        expect(g.layerBox(0).x - g.boundaryX(0) - spacing.marker).toBeGreaterThanOrEqual((10 * spacing.digit) / 2);
    });

    it("widens a timestep for overlapping comparators", () => {
        const wide: Network = {
            n: 4,
            layers: [
                [
                    { a: 0, b: 2, dir: "asc" },
                    { a: 1, b: 3, dir: "asc" },
                ],
            ],
        };
        const g = networkGeometry(wide, spacing);
        expect(g.layerBox(0).width).toBe(8);
        expect(g.comparatorX(0, 1) - g.comparatorX(0, 0)).toBe(4);
    });

    it("rejects positions that do not exist", () => {
        const g = networkGeometry(net, spacing);
        expect(() => g.layerBox(2)).toThrow(RangeError);
        expect(() => g.comparatorX(1, 0)).toThrow(RangeError);
        expect(() => g.comparatorX(0, 9)).toThrow(RangeError);
        expect(() => g.boundaryX(3)).toThrow(RangeError);
        expect(() => g.boundaryX(-1)).toThrow(RangeError);
        expect(() => g.channelY(3)).toThrow(RangeError);
    });

    it("handles a network without timesteps", () => {
        const g = networkGeometry({ n: 1, layers: [] }, spacing);
        expect([g.wireStart, g.wireEnd, g.boundaryX(0)]).toEqual([5, 13, 9]);
    });
});
