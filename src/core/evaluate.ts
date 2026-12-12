import { applyComparator } from "./network";
import type { Layer, Network } from "./types";

export interface Trace {
    /** `values[t]` holds the channel values before timestep t; the last entry is the output. */
    readonly values: readonly (readonly number[])[];
    /** `swapped[t][i]` tells whether comparator i of timestep t exchanged its values. */
    readonly swapped: readonly (readonly boolean[])[];
}

function assertLength(net: Network, values: readonly number[]): void {
    if (values.length !== net.n) {
        throw new RangeError(`expected ${net.n} start values, got ${values.length}`);
    }
}

/** Apply all comparators of a layer in place; returns which of them swapped. */
function applyLayer(values: number[], l: Layer): boolean[] {
    return l.map((c) => applyComparator(values, c));
}

/** Run the network on the given start values and record every intermediate state. */
export function evaluate(net: Network, start: readonly number[]): Trace {
    assertLength(net, start);
    const values: number[][] = [[...start]];
    const swapped: boolean[][] = [];
    for (const l of net.layers) {
        const next = [...(values.at(-1) ?? start)];
        swapped.push(applyLayer(next, l));
        values.push(next);
    }
    return { values, swapped };
}

/** Output of the network for the given input, without recording intermediate states. */
export function run(net: Network, input: readonly number[]): number[] {
    assertLength(net, input);
    const out = [...input];
    for (const l of net.layers) {
        applyLayer(out, l);
    }
    return out;
}
