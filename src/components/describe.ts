/** Plain-text descriptions of the network for screen readers. */
import { isSorted } from "../core/network";
import type { Layer } from "../core/types";

/**
 * One timestep in words, e.g. "0–1 ascending, swapped; 2–3 descending, kept".
 * `swapped` is omitted while start values are missing.
 */
export function describeTimestep(l: Layer, swapped?: readonly boolean[]): string {
    if (l.length === 0) {
        return "no comparators";
    }
    return l
        .map((c, i) => {
            const direction = c.dir === "asc" ? "ascending" : "descending";
            const outcome = swapped?.[i];
            const suffix = outcome === undefined ? "" : outcome ? ", swapped" : ", kept";
            return `${c.a}–${c.b} ${direction}${suffix}`;
        })
        .join("; ");
}

/** The result in words; `output` is null while `missing` start values are not set. */
export function describeResult(missing: number, output: readonly number[] | null): string {
    if (output === null) {
        return `${missing} start value${missing === 1 ? "" : "s"} missing`;
    }
    return isSorted(output) ? "sorted" : "not sorted";
}
