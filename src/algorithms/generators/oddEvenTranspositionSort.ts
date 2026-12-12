import { NotImplemented } from "../notImplemented";
import type { OpGenerator } from "../../core/types";

/**
 * Odd-even transposition sort: n rounds; even rounds compare the pairs
 * (0,1), (2,3), ...; odd rounds compare (1,2), (3,4), ...
 *
 * Must produce (checked by tests/algorithms/sorters.test.ts):
 * - a network that sorts every input, for any n >= 1
 * - depth n for n >= 3 (one timestep per round), depth 1 for n = 2 (the
 *   second round is empty) and depth 0 for n = 1
 * - only neighbouring comparators
 *
 * Relevant for meshes and GPUs: every round is one parallel step with only
 * local communication.
 *
 * Stub: implement it as a generator (`export function* ...`) that yields
 * cmp(x, y), layer() and note(text, region) from src/core/ops.ts.
 */
export function oddEvenTranspositionSort(n: number): OpGenerator {
    throw new NotImplemented("oddEvenTranspositionSort", n);
}
