import { NotImplemented } from "../notImplemented";
import type { OpGenerator } from "../../core/types";

/**
 * Batcher's merge exchange sort (Knuth's Algorithm M), for any n.
 *
 * Must produce (checked by tests/algorithms/sorters.test.ts):
 * - a network that sorts every input, for any n >= 1
 * - with t = ceil(log2 n): depth at most t(t+1)/2 when every pass of the
 *   algorithm is one timestep (yield layer() after each pass)
 * - for n = 2^t: (t^2 - t + 4) * 2^(t-2) - 1 comparators, like odd-even merge sort
 *
 * Reference: Knuth, TAOCP Vol. 3, Section 5.2.2, Algorithm M.
 *
 * Stub: implement it as a generator (`export function* ...`) that yields
 * cmp(x, y), layer() and note(text, region) from src/core/ops.ts.
 */
export function mergeExchangeSort(n: number): OpGenerator {
    throw new NotImplemented("mergeExchangeSort", n);
}
