/**
 * Spec for the sorting network generators in src/algorithms/generators.
 * A generator's tests are skipped while it still throws NotImplemented.
 */
import { describe, expect, it } from "vitest";
import { isImplemented, isPowerOfTwo, SORTER_IDS, sorters, type SorterId, type SorterInfo } from "../../src/algorithms";
import { depth, isSorted, size, validateNetwork } from "../../src/core/network";
import { build } from "../../src/core/ops";
import type { Network } from "../../src/core/types";
import { run } from "../../src/core/evaluate";
import { comparators, firstComparators, sortsChannels, sortsEveryInput, zeroOneInputs } from "../support/reference";

const ANY_SIZES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const POW2_SIZES = [1, 2, 4, 8, 16];

const ceilLog2 = (n: number): number => Math.ceil(Math.log2(n));
const batcherSize = (n: number): number => {
    const t = ceilLog2(n);
    return t === 0 ? 0 : (t * t - t + 4) * 2 ** (t - 2) - 1;
};
const triangular = (n: number): number => (n * (n - 1)) / 2;

/** For every 0-1 input: channels from..n-1 are sorted and none is below a channel above `from`. */
function holdsLargestSorted(net: Network, from: number): boolean {
    for (const input of zeroOneInputs(net.n)) {
        const out = run(net, input);
        const top = out.slice(0, from);
        const bottom = out.slice(from);
        if (!isSorted(bottom) || Math.max(...top) > Math.min(...bottom)) {
            return false;
        }
    }
    return true;
}

/** n(n-1)/2 comparators between neighbouring channels, one per timestep. */
function expectAdjacentAndSequential(n: number, net: Network): void {
    expect(size(net)).toBe(triangular(n));
    expect(depth(net)).toBe(triangular(n));
    expect(comparators(net).every((c) => c.b === c.a + 1)).toBe(true);
}

/** Extra properties per algorithm, on top of "valid network that sorts every input". */
const specs: Record<SorterId, (n: number, net: Network) => void> = {
    insertion: (n, net) => {
        expectAdjacentAndSequential(n, net);
        // After the first 1 + 2 + ... + i comparators, channels 0..i are sorted.
        for (let i = 1; i < n; i++) {
            const top = Array.from({ length: i + 1 }, (_, ch) => ch);
            expect(sortsChannels(firstComparators(net, triangular(i + 1)), top), `channels 0..${i}`).toBe(true);
        }
    },
    selection: (n, net) => {
        expectAdjacentAndSequential(n, net);
        // After the first (n-1) + ... + i comparators, channels i..n-1 hold the largest values, sorted.
        for (let i = n - 1; i >= 1; i--) {
            const count = triangular(n) - triangular(i);
            expect(holdsLargestSorted(firstComparators(net, count), i), `channels ${i}..${n - 1}`).toBe(true);
        }
    },
    oet: (n, net) => {
        expect(depth(net)).toBe(n >= 3 ? n : n - 1);
        expect(comparators(net).every((c) => c.b === c.a + 1)).toBe(true);
    },
    "merge-exchange": (n, net) => {
        const t = ceilLog2(n);
        expect(depth(net)).toBeLessThanOrEqual((t * (t + 1)) / 2);
        if (isPowerOfTwo(n)) {
            expect(size(net)).toBe(batcherSize(n));
        }
    },
    "odd-even-merge": (n, net) => {
        const t = ceilLog2(n);
        expect(depth(net)).toBe((t * (t + 1)) / 2);
        expect(size(net)).toBe(batcherSize(n));
    },
    bitonic: (n, net) => {
        const t = ceilLog2(n);
        if (n >= 4) {
            expect(comparators(net).some((c) => c.dir === "desc")).toBe(true);
        }
        expect(depth(net)).toBe((t * (t + 1)) / 2);
        expect(size(net)).toBe((n * t * (t + 1)) / 4);
    },
    pairwise: (n, net) => {
        const t = ceilLog2(n);
        expect(depth(net)).toBe((t * (t + 1)) / 2);
        expect(size(net)).toBe(batcherSize(n));
    },
};

function describeSorter(info: SorterInfo): void {
    const implemented = isImplemented(() => info.generate(info.sizes === "pow2" ? 4 : 3));
    describe.skipIf(!implemented)(`${info.name} (${info.id})`, () => {
        const sizes = info.sizes === "pow2" ? POW2_SIZES : ANY_SIZES;
        it.each(sizes)("n=%i: valid network that sorts every input", (n) => {
            const net = build(n, info.generate);
            expect(net.n).toBe(n);
            expect(validateNetwork(net)).toEqual([]);
            expect(sortsEveryInput(net)).toBe(true);
        });

        it.each(sizes)("n=%i: size and depth", (n) => {
            specs[info.id](n, build(n, info.generate));
        });

        if (info.sizes === "pow2") {
            it.each([3, 6, 12])("n=%i: rejects sizes that are not powers of two", (n) => {
                expect(() => build(n, info.generate)).toThrow(RangeError);
            });
        }
    });
}

describe("sorting network generators", () => {
    it("registers every generator id exactly once", () => {
        expect(sorters.map((s) => s.id).toSorted()).toEqual([...SORTER_IDS].toSorted());
    });

    for (const info of sorters) {
        describeSorter(info);
    }
});
