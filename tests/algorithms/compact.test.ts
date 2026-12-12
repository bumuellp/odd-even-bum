/** Spec for src/algorithms/transforms/compact.ts (minimum-time optimization). */
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { compact, isImplemented, sorter } from "../../src/algorithms";
import { depth, validateNetwork } from "../../src/core/network";
import { build } from "../../src/core/ops";
import type { Network } from "../../src/core/types";
import { arbitraryNetwork, comparatorMultiset, PROBE_NETWORK, sameOutputs, sequential } from "../support/reference";

const implemented = isImplemented(() => compact(PROBE_NETWORK));

function sharesChannel(net: Network, t: number, a: number, b: number): boolean {
    return (net.layers[t] ?? []).some((c) => c.a === a || c.a === b || c.b === a || c.b === b);
}

describe.skipIf(!implemented)("compact", () => {
    it("parallelizes a small sequential network", () => {
        const input = sequential(4, [
            [0, 1],
            [2, 3],
            [1, 2],
            [0, 1],
            [2, 3],
        ]);
        const result = compact(input);
        expect(depth(result)).toBe(3);
        expect(result.layers.map((l) => l.length)).toEqual([2, 1, 2]);
    });

    it("keeps comparators, outputs and validity; leaves no comparator able to move earlier", () => {
        fc.assert(
            fc.property(arbitraryNetwork({ maxN: 7, desc: true }), (net) => {
                const result = compact(net);
                expect(validateNetwork(result)).toEqual([]);
                expect(comparatorMultiset(result)).toEqual(comparatorMultiset(net));
                expect(sameOutputs(result, net)).toBe(true);
                expect(depth(result)).toBeLessThanOrEqual(depth(net));
                expect(result.layers.every((l) => l.length > 0)).toBe(true);
                result.layers.forEach((l, t) => {
                    if (t > 0) {
                        for (const c of l) {
                            expect(sharesChannel(result, t - 1, c.a, c.b)).toBe(true);
                        }
                    }
                });
            }),
        );
    });

    it("is idempotent", () => {
        fc.assert(
            fc.property(arbitraryNetwork(), (net) => {
                const once = compact(net);
                expect(compact(once)).toEqual(once);
            }),
        );
    });

    const insertion = sorter("insertion");
    const selection = sorter("selection");
    it.skipIf(!isImplemented(() => insertion.generate(3)) || !isImplemented(() => selection.generate(3)))(
        "turns the insertion and selection networks into the same network",
        () => {
            for (let n = 2; n <= 10; n++) {
                expect(compact(build(n, insertion.generate))).toEqual(compact(build(n, selection.generate)));
            }
        },
    );

    for (const info of [insertion, selection]) {
        it.skipIf(!isImplemented(() => info.generate(3)))(`turns ${info.name} into depth 2n-3`, () => {
            for (let n = 2; n <= 10; n++) {
                expect(depth(compact(build(n, info.generate)))).toBe(2 * n - 3);
            }
        });
    }
});
