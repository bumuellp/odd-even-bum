import { NotImplemented } from "../notImplemented";
import type { OpGenerator } from "../../core/types";

/**
 * Bitonic sorter for n a power of two: sort the halves in opposite directions
 * (giving a bitonic sequence), then apply half-cleaners recursively.
 * Use descending comparators: cmp(x, y, "desc").
 *
 * Must produce (checked by tests/algorithms/sorters.test.ts), for n = 2^t:
 * - a network that sorts every input into ascending order
 * - at least one descending comparator for n >= 4
 * - depth t(t+1)/2
 * - n * t(t+1)/4 comparators (24 for n = 8)
 *
 * Throw a RangeError when n is not a power of two.
 * Reference: K. E. Batcher, "Sorting networks and their applications", 1968.
 *
 * Stub: implement it as a generator (`export function* ...`) that yields
 * cmp(x, y), layer() and note(text, region) from src/core/ops.ts.
 */
export function bitonicSort(n: number): OpGenerator {
    throw new NotImplemented("bitonicSort", n);
}
