/** Spec for the zero-one principle verifiers in src/algorithms/verify. */
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { isImplemented, verifyBitsliced, verifyZeroOne } from "../../src/algorithms";
import { run } from "../../src/core/evaluate";
import { isSorted } from "../../src/core/network";
import type { Network, VerifyResult } from "../../src/core/types";
import { allPairsSorter, arbitraryNetwork, PROBE_NETWORK, sortsEveryInput } from "../support/reference";

const verifiers = [
    { name: "verifyZeroOne", verify: verifyZeroOne, maxN: 16, checksAllAtOnce: false },
    { name: "verifyBitsliced", verify: verifyBitsliced, maxN: 20, checksAllAtOnce: true },
];

function expectCorrect(net: Network, result: VerifyResult, checksAllAtOnce: boolean): void {
    expect(result.sorts).toBe(sortsEveryInput(net));
    if (result.sorts) {
        expect(result.checked).toBe(2 ** net.n);
    } else {
        const ce = result.counterexample;
        expect(ce).toHaveLength(net.n);
        expect(ce.every((x) => x === 0 || x === 1)).toBe(true);
        expect(isSorted(run(net, ce))).toBe(false);
        if (checksAllAtOnce) {
            expect(result.checked).toBe(2 ** net.n);
        } else {
            expect(result.checked).toBeGreaterThanOrEqual(1);
            expect(result.checked).toBeLessThanOrEqual(2 ** net.n);
        }
    }
}

for (const { name, verify, maxN, checksAllAtOnce } of verifiers) {
    describe.skipIf(!isImplemented(() => verify(PROBE_NETWORK)))(name, () => {
        it("accepts sorting networks", () => {
            for (let n = 1; n <= 8; n++) {
                expectCorrect(allPairsSorter(n), verify(allPairsSorter(n)), checksAllAtOnce);
            }
        });

        it("rejects a network missing its last comparator, with a counterexample", () => {
            const sorter = allPairsSorter(5);
            const broken: Network = { n: 5, layers: sorter.layers.slice(0, -1) };
            const result = verify(broken);
            expect(result.sorts).toBe(false);
            expectCorrect(broken, result, checksAllAtOnce);
        });

        it("agrees with the reference on random networks", () => {
            fc.assert(
                fc.property(arbitraryNetwork({ maxN: 6, maxLayers: 14, desc: true }), (net) => {
                    expectCorrect(net, verify(net), checksAllAtOnce);
                }),
            );
        });

        it("rejects networks with more than 24 channels", () => {
            expect(() => verify({ n: 25, layers: [] })).toThrow(RangeError);
        });

        // Correctness only; speed is measured by `npm run test:perf` (tests/perf), not in CI.
        it(`handles n=${maxN}`, { timeout: 60_000 }, () => {
            expect(verify(allPairsSorter(maxN)).sorts).toBe(true);
        });
    });
}
