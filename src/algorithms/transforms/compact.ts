import { NotImplemented } from "../notImplemented";
import type { Network } from "../../core/types";

/**
 * Minimum-time optimization: move every comparator to the earliest timestep
 * it can run in without changing what the network computes.
 *
 * A comparator may not move before (or into the timestep of) an earlier
 * comparator that shares a channel with it; otherwise the order of
 * comparators is free.
 *
 * Must produce (checked by tests/algorithms/compact.test.ts):
 * - the same comparators, the same output for every input
 * - no comparator can move one timestep earlier: each comparator in timestep
 *   t > 0 shares a channel with a comparator in timestep t - 1
 * - no empty timesteps
 * - every timestep in canonical order, by upper channel (see sortLayer in
 *   src/core/network.ts; validateNetwork reports other orders)
 * - depth 2n - 3 for the insertion and selection networks (n >= 2)
 */
export function compact(net: Network): Network {
    throw new NotImplemented("compact", net);
}
