/**
 * What the visualizer shows for a state, as plain data: which value columns
 * are visible, how each comparator is drawn and what the result is. The Svelte
 * component only turns this into SVG; the rules live here and are unit-tested.
 */
import { evaluate } from "../core/evaluate";
import { completeValues, isSorted } from "../core/network";
import type { Comparator } from "../core/types";
import type { VizState } from "../core/url";
import { describeResult, describeTimestep } from "./describe";
import { spanGroup } from "./spanColors";

/**
 * - future: not applied yet (step <= its timestep)
 * - swapped / kept: applied, and it did or did not exchange its values
 * - applied: applied, but start values are missing so the outcome is unknown
 */
export type ComparatorState = "future" | "swapped" | "kept" | "applied";

export interface ComparatorView {
    readonly comparator: Comparator;
    readonly color: string;
    readonly state: ComparatorState;
}

export interface ValueColumn {
    /** Values after `t` timesteps; null where a start value is missing. */
    readonly t: number;
    readonly values: readonly (number | null)[];
    /** True for the output column (t = number of timesteps). */
    readonly isOutput: boolean;
}

export interface View {
    readonly comparators: readonly (readonly ComparatorView[])[];
    /** Columns 0..step when all start values are set; otherwise only the start column. */
    readonly columns: readonly ValueColumn[];
    /** Values after the current step, or null while start values are missing. */
    readonly current: readonly number[] | null;
    /** Output values, or null while start values are missing. */
    readonly output: readonly number[] | null;
    readonly sorted: boolean;
    /** Show the ✓/✗ verdict: only at the last step, with a known output. */
    readonly showVerdict: boolean;
    readonly missing: number;
    readonly resultText: string;
    /** One screen-reader line per timestep, e.g. "applied: 0–1 ascending, swapped". */
    readonly timesteps: readonly string[];
}

export function buildView(viz: VizState): View {
    const { network, step } = viz;
    const last = network.layers.length;
    const start = completeValues(viz.values);
    const trace = start === null ? null : evaluate(network, start);
    const output = trace?.values.at(-1) ?? null;
    const missing = viz.values.filter((v) => v === null).length;

    const comparators = network.layers.map((l, t) =>
        l.map((comparator, i): ComparatorView => {
            const swapped = trace?.swapped[t]?.[i];
            const state: ComparatorState =
                t >= step ? "future" : swapped === undefined ? "applied" : swapped ? "swapped" : "kept";
            return { comparator, color: spanGroup(comparator).color, state };
        }),
    );

    const timesteps = network.layers.map((l, t) => {
        const views = comparators[t] ?? [];
        // Name the outcome only when every comparator of the timestep has a known one.
        const known = views.every((c) => c.state === "swapped" || c.state === "kept");
        const swapped = known ? views.map((c) => c.state === "swapped") : undefined;
        return `${t < step ? "applied" : "not applied yet"}: ${describeTimestep(l, swapped)}`;
    });

    const rows: readonly (readonly (number | null)[])[] =
        trace === null ? [viz.values] : trace.values.slice(0, step + 1);
    const columns = rows.map((values, t) => ({ t, values, isOutput: trace !== null && t === last }));

    return {
        comparators,
        columns,
        current: trace?.values[step] ?? null,
        output,
        sorted: output !== null && isSorted(output),
        showVerdict: output !== null && step === last,
        missing,
        resultText: describeResult(missing, output),
        timesteps,
    };
}
