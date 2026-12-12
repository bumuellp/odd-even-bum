import { describe, expect, it } from "vitest";
import { cmp, collect, LayerConflictError, layer, note } from "../../src/core/ops";

describe("cmp", () => {
    it("normalizes channel order and keeps the direction", () => {
        expect(cmp(3, 1)).toEqual({ kind: "cmp", a: 1, b: 3, dir: "asc" });
        expect(cmp(0, 2, "desc")).toEqual({ kind: "cmp", a: 0, b: 2, dir: "desc" });
    });

    it("rejects a comparator on a single channel", () => {
        expect(() => cmp(2, 2)).toThrow(RangeError);
    });
});

describe("collect", () => {
    it("groups comparators into layers closed by layer()", () => {
        const net = collect(4, [cmp(0, 1), cmp(2, 3), layer(), note("merge"), cmp(1, 2), layer()]);
        expect(net.layers).toEqual([
            [
                { a: 0, b: 1, dir: "asc" },
                { a: 2, b: 3, dir: "asc" },
            ],
            [{ a: 1, b: 2, dir: "asc" }],
        ]);
    });

    it("ignores layer() on an empty layer", () => {
        expect(collect(2, [layer(), cmp(0, 1), layer(), layer()]).layers).toHaveLength(1);
    });

    it("rejects a channel used twice in one layer", () => {
        expect(() => collect(3, [cmp(0, 1), cmp(1, 2)])).toThrow(LayerConflictError);
    });

    it("rejects channels outside the network", () => {
        expect(() => collect(2, [cmp(0, 2)])).toThrow(RangeError);
    });

    it("rejects raw operations that break the comparator rules", () => {
        expect(() => collect(3, [{ kind: "cmp", a: 2, b: 1, dir: "asc" }])).toThrow(RangeError);
        expect(() => collect(3, [{ kind: "cmp", a: 0.5, b: 2, dir: "asc" }])).toThrow(RangeError);
    });

    it.each([0, 33, 2.5])("rejects n=%s", (n) => {
        expect(() => collect(n, [])).toThrow(RangeError);
    });

    it("returns layers in canonical order", () => {
        expect(collect(4, [cmp(2, 3), cmp(0, 1)]).layers[0]?.map((c) => c.a)).toEqual([0, 2]);
    });
});
