import { NotImplemented } from "../notImplemented";
import type { Network, VerifyResult } from "../../core/types";

/**
 * Zero-one principle, straightforward version: a network sorts every input
 * if and only if it sorts all 2^n inputs made of 0s and 1s.
 *
 * Must produce (checked by tests/algorithms/verify.test.ts):
 * - { sorts: true, checked: 2^n } for sorting networks
 * - { sorts: false, checked, counterexample } otherwise, where counterexample
 *   is a 0-1 input (length n) the network leaves unsorted and checked is the
 *   number of inputs tried up to and including it
 * - a RangeError for n > 24 (2^24 inputs is the supported maximum)
 *
 * Speed target (tests/perf, `npm run test:perf`): n = 16 in under 10 seconds.
 */
export function verifyZeroOne(net: Network): VerifyResult {
    throw new NotImplemented("verifyZeroOne", net);
}
