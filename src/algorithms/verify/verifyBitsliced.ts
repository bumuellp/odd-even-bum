import { NotImplemented } from "../notImplemented";
import type { Network, VerifyResult } from "../../core/types";

/**
 * Zero-one principle, bit-sliced: test all 2^n 0-1 inputs at once. Give each
 * channel a bit vector with one bit per input; a comparator then becomes two
 * bitwise operations on its channels' vectors.
 *
 * Must produce (checked by tests/algorithms/verify.test.ts):
 * - the same `sorts` answer as verifyZeroOne
 * - checked = 2^n in both cases, since all inputs are tested at once
 * - a valid 0-1 counterexample when it does not sort
 * - a RangeError for n > 24 (2^24 inputs is the supported maximum)
 *
 * Speed target (tests/perf, `npm run test:perf`): n = 20 in under a second.
 */
export function verifyBitsliced(net: Network): VerifyResult {
    throw new NotImplemented("verifyBitsliced", net);
}
