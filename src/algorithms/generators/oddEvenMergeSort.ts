import { NotImplemented } from "../notImplemented";
import type { OpGenerator } from "../../core/types";

/**
 * Batcher's odd-even merge sort, recursive form, for n a power of two:
 * sort both halves, then merge them with the odd-even merging network.
 *
 * Must produce (checked by tests/algorithms/sorters.test.ts), for n = 2^t:
 * - a network that sorts every input
 * - depth t(t+1)/2
 * - (t^2 - t + 4) * 2^(t-2) - 1 comparators (19 for n = 8)
 *
 * Throw a RangeError when n is not a power of two.
 * Reference: K. E. Batcher, "Sorting networks and their applications", 1968.
 *
 * Stub: implement it as a generator (`export function* ...`) that yields
 * cmp(x, y), layer() and note(text, region) from src/core/ops.ts.
 */
export function oddEvenMergeSort(n: number): OpGenerator {
    throw new NotImplemented("oddEvenMergeSort", n);
}
