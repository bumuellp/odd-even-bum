import { NotImplemented } from "../notImplemented";
import type { OpGenerator } from "../../core/types";

/**
 * Parberry's pairwise sorting network for n a power of two.
 *
 * Must produce (checked by tests/algorithms/sorters.test.ts), for n = 2^t:
 * - a network that sorts every input
 * - depth t(t+1)/2
 * - (t^2 - t + 4) * 2^(t-2) - 1 comparators (same as odd-even merge sort)
 *
 * Throw a RangeError when n is not a power of two.
 * Reference: I. Parberry, "The pairwise sorting network", 1992.
 *
 * Stub: implement it as a generator (`export function* ...`) that yields
 * cmp(x, y), layer() and note(text, region) from src/core/ops.ts.
 */
export function pairwiseSort(n: number): OpGenerator {
    throw new NotImplemented("pairwiseSort", n);
}
