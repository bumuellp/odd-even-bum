import { NotImplemented } from "../notImplemented";
import type { OpGenerator } from "../../core/types";

/**
 * Selection sort as a network: the maximum of channels 0..i is carried down to
 * channel i, for i = n-1 down to 1 (the "bubble" pattern).
 *
 * Must produce (checked by tests/algorithms/sorters.test.ts):
 * - a network that sorts every input, for any n >= 1
 * - only comparators between neighbouring channels (i, i+1)
 * - exactly one comparator per timestep (yield layer() after every comparator)
 * - n(n-1)/2 comparators
 * - after the first (n-1) + (n-2) + ... + i comparators, channels i..n-1 hold
 *   the largest values in sorted order, for every input and every i in 1..n-1
 *
 * After compaction it becomes the same network as insertionSort.
 * Reference: Knuth, TAOCP Vol. 3, Section 5.3.4 (selection network).
 *
 * Stub: implement it as a generator (`export function* ...`) that yields
 * cmp(x, y), layer() and note(text, region) from src/core/ops.ts.
 */
export function selectionSort(n: number): OpGenerator {
    throw new NotImplemented("selectionSort", n);
}
