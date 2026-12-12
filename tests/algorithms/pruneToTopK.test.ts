/** Spec for src/algorithms/transforms/pruneToTopK.ts (n-largest selection). */
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { isImplemented, pruneToTopK } from "../../src/algorithms";
import { size, validateNetwork } from "../../src/core/network";
import type { Network } from "../../src/core/types";
import { allPairsSorter, arbitraryNetwork, PROBE_NETWORK, sameOutputs } from "../support/reference";

const implemented = isImplemented(() => pruneToTopK(PROBE_NETWORK, 1));

const bottom = (n: number, k: number): number[] => Array.from({ length: k }, (_, i) => n - k + i);

/** Channels whose value can still reach one of `targets` from the start of timestep t. */
function influencers(net: Network, t: number, targets: readonly number[]): Set<number> {
    const reach = new Set(targets);
    for (let lt = net.layers.length - 1; lt >= t; lt--) {
        for (const c of net.layers[lt] ?? []) {
            if (reach.has(c.a) || reach.has(c.b)) {
                reach.add(c.a).add(c.b);
            }
        }
    }
    return reach;
}

describe.skipIf(!implemented)("pruneToTopK", () => {
    it("keeps the bottom k outputs of a sorting network unchanged", () => {
        const sorter = allPairsSorter(6);
        for (let k = 1; k <= 6; k++) {
            const result = pruneToTopK(sorter, k);
            expect(validateNetwork(result)).toEqual([]);
            expect(sameOutputs(result, sorter, bottom(6, k))).toBe(true);
            expect(size(result)).toBeLessThanOrEqual(size(sorter));
        }
    });

    it.each([0, 5, 1.5, -1])("rejects k=%s on 4 channels", (k) => {
        expect(() => pruneToTopK({ n: 4, layers: [] }, k)).toThrow(RangeError);
    });

    it("drops comparators that cannot reach the bottom channels", () => {
        const sorter4: Network = {
            n: 4,
            layers: [
                [
                    { a: 0, b: 1, dir: "asc" },
                    { a: 2, b: 3, dir: "asc" },
                ],
                [
                    { a: 0, b: 2, dir: "asc" },
                    { a: 1, b: 3, dir: "asc" },
                ],
                [{ a: 1, b: 2, dir: "asc" }],
            ],
        };
        expect(pruneToTopK(sorter4, 1).layers).toEqual([sorter4.layers[0], [{ a: 1, b: 3, dir: "asc" }], []]);
    });

    it("keeps a subset of comparators in place, each able to influence the bottom k channels", () => {
        fc.assert(
            fc.property(arbitraryNetwork({ desc: true }), fc.nat(), (net, rawK) => {
                const k = 1 + (rawK % net.n);
                const result = pruneToTopK(net, k);
                expect(validateNetwork(result)).toEqual([]);
                expect(result.layers).toHaveLength(net.layers.length);
                expect(sameOutputs(result, net, bottom(net.n, k))).toBe(true);
                result.layers.forEach((l, t) => {
                    for (const c of l) {
                        expect(net.layers[t]).toContainEqual(c);
                        // Influence is measured in the kept network, after this timestep.
                        const reach = influencers(result, t + 1, bottom(net.n, k));
                        expect(reach.has(c.a) || reach.has(c.b)).toBe(true);
                    }
                });
            }),
        );
    });
});
