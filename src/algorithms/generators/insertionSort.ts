import { NotImplemented } from "../notImplemented";
import type { OpGenerator } from "../../core/types";

/**
 * Insertion sort as a network: channels 0..i-1 are already sorted and the
 * value on channel i is moved up to its place.
 *
 * Must produce (checked by tests/algorithms/sorters.test.ts):
 * - a network that sorts every input, for any n >= 1
 * - only comparators between neighbouring channels (i, i+1)
 * - exactly one comparator per timestep: yield layer() after every comparator,
 *   so the compaction transform can show the parallelism later
 * - n(n-1)/2 comparators
 * - after the first 1 + 2 + ... + i comparators, channels 0..i are sorted,
 *   for every input and every i in 1..n-1
 *
 * Reference: Knuth, TAOCP Vol. 3, Section 5.3.4 (insertion network).
 *
 * Stub: implement it as a generator (`export function* ...`) that yields
 * cmp(x, y), layer() and note(text, region) from src/core/ops.ts.
 */
export function insertionSort(n: number): OpGenerator {
    throw new NotImplemented("insertionSort", n);
}
