import { NotImplemented } from "../notImplemented";
import type { Network } from "../../core/types";

export interface ComparatorPosition {
    /** Timestep. */
    readonly t: number;
    /** Index of the comparator within its timestep. */
    readonly index: number;
}

/**
 * Find comparators that never exchange their values, for any input.
 * By the zero-one principle it suffices to look at 0-1 inputs.
 *
 * Must produce (checked by tests/algorithms/findRedundant.test.ts):
 * - exactly the comparators that swap on no input, ordered by (t, index)
 * - a RangeError for n > 24, like the verifiers (2^n inputs)
 */
export function findRedundant(net: Network): ComparatorPosition[] {
    throw new NotImplemented("findRedundant", net);
}
