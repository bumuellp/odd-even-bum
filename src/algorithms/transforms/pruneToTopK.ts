import { NotImplemented } from "../notImplemented";
import type { Network } from "../../core/types";

/**
 * n-largest selection: from a sorting network, keep only the comparators
 * that can influence the bottom k channels (n-k..n-1), where the k largest
 * values end up.
 *
 * Must produce (checked by tests/algorithms/pruneToTopK.test.ts):
 * - a subset of the comparators, in their original timesteps
 * - for every input, the bottom k outputs are the same as in the original
 * - every kept comparator touches a channel that later reaches one of the
 *   bottom k channels through kept comparators; a channel that is itself one
 *   of the bottom k counts as reaching them
 * - a RangeError when k is not an integer in 1..n
 */
export function pruneToTopK(net: Network, k: number): Network {
    throw new NotImplemented("pruneToTopK", net, k);
}
