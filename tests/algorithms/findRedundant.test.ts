/** Spec for src/algorithms/transforms/findRedundant.ts. */
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { findRedundant, isImplemented } from "../../src/algorithms";
import type { Network } from "../../src/core/types";
import { arbitraryNetwork, PROBE_NETWORK, swapsForSomeInput } from "../support/reference";

const implemented = isImplemented(() => findRedundant(PROBE_NETWORK));

describe.skipIf(!implemented)("findRedundant", () => {
    it("finds a repeated comparator", () => {
        const net: Network = {
            n: 2,
            layers: [[{ a: 0, b: 1, dir: "asc" }], [{ a: 0, b: 1, dir: "asc" }]],
        };
        expect(findRedundant(net)).toEqual([{ t: 1, index: 0 }]);
    });

    it("rejects networks with more than 24 channels", () => {
        expect(() => findRedundant({ n: 25, layers: [] })).toThrow(RangeError);
    });

    it("returns exactly the comparators that never swap, ordered by (t, index)", () => {
        fc.assert(
            fc.property(arbitraryNetwork({ desc: true }), (net) => {
                const expected = net.layers.flatMap((l, t) =>
                    l.flatMap((_, index) => (swapsForSomeInput(net, t, index) ? [] : [{ t, index }])),
                );
                expect(findRedundant(net)).toEqual(expected);
            }),
        );
    });
});
