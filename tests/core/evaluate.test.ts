import { describe, expect, it } from "vitest";
import { evaluate, run } from "../../src/core/evaluate";
import type { Network } from "../../src/core/types";

const net: Network = {
    n: 3,
    layers: [[{ a: 0, b: 1, dir: "asc" }], [], [{ a: 1, b: 2, dir: "asc" }]],
};

describe("evaluate", () => {
    it("records the values before every timestep and the output", () => {
        const trace = evaluate(net, [3, 1, 2]);
        expect(trace.values).toEqual([
            [3, 1, 2],
            [1, 3, 2],
            [1, 3, 2],
            [1, 2, 3],
        ]);
        expect(trace.swapped).toEqual([[true], [], [true]]);
    });

    it("does not modify the start values", () => {
        const input = [3, 1, 2];
        evaluate(net, input);
        expect(input).toEqual([3, 1, 2]);
    });

    it("rejects the wrong number of start values", () => {
        expect(() => evaluate(net, [1, 2])).toThrow(RangeError);
    });
});

describe("run", () => {
    it("returns the output of evaluate without modifying the input", () => {
        const input = [3, 1, 2];
        expect(run(net, input)).toEqual(evaluate(net, input).values.at(-1));
        expect(input).toEqual([3, 1, 2]);
    });

    it("rejects the wrong number of values", () => {
        expect(() => run(net, [1])).toThrow(RangeError);
    });
});
