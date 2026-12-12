/**
 * Speed targets of the verifiers. Wall-clock limits depend on the machine, so
 * they are not part of `npm test` (CI, pre-commit); run `npm run test:perf`.
 */
import { describe, expect, it } from "vitest";
import { isImplemented, verifyBitsliced, verifyZeroOne } from "../../src/algorithms";
import { allPairsSorter, PROBE_NETWORK } from "../support/reference";

const targets = [
    { name: "verifyZeroOne", verify: verifyZeroOne, n: 16, limitMs: 10_000 },
    { name: "verifyBitsliced", verify: verifyBitsliced, n: 20, limitMs: 1_000 },
];

for (const { name, verify, n, limitMs } of targets) {
    describe.skipIf(!isImplemented(() => verify(PROBE_NETWORK)))(name, () => {
        it(`verifies n=${n} within ${limitMs} ms`, { timeout: limitMs * 5 }, () => {
            const started = performance.now();
            expect(verify(allPairsSorter(n)).sorts).toBe(true);
            expect(performance.now() - started).toBeLessThan(limitMs);
        });
    });
}
