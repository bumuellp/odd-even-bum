import type { Comparator, Layer, Network } from "./types";

export const MAX_CHANNELS = 32;
export const MAX_LAYERS = 256;

/** Number of non-empty layers. */
export function depth(net: Network): number {
    return net.layers.filter((l) => l.length > 0).length;
}

/** Total number of comparators. */
export function size(net: Network): number {
    return net.layers.reduce((sum, l) => sum + l.length, 0);
}

/** ⌈log2 n!⌉: lower bound on the comparisons any comparison sort needs in the worst case. */
export function comparisonLowerBound(n: number): number {
    let log2Factorial = 0;
    for (let i = 2; i <= n; i++) {
        log2Factorial += Math.log2(i);
    }
    return Math.max(0, Math.ceil(log2Factorial - 1e-9));
}

// --- Validation rules (the single source for core, URL decoding and collect) ---

export function isValidChannelCount(n: number): boolean {
    return Number.isInteger(n) && n >= 1 && n <= MAX_CHANNELS;
}

/** Why `c` breaks the comparator rules on `n` channels, without naming it; null when valid. */
export function comparatorReason(c: Comparator, n: number): string | null {
    if (!Number.isInteger(c.a) || !Number.isInteger(c.b)) {
        return "needs whole channel numbers";
    }
    if (c.a < 0 || c.b < 0 || c.a >= n || c.b >= n) {
        return `uses a channel outside 0..${n - 1}`;
    }
    if (c.a === c.b) {
        return "connects a channel to itself";
    }
    if (c.a > c.b) {
        return "must list the upper channel first (a < b)";
    }
    if (c.dir !== "asc" && c.dir !== "desc") {
        return "has an unknown direction";
    }
    return null;
}

/** Why `c` is not a valid comparator on `n` channels, or null when it is. */
export function comparatorError(c: Comparator, n: number): string | null {
    const reason = comparatorReason(c, n);
    return reason === null ? null : `comparator ${c.a}-${c.b} ${reason}`;
}

/** Channels of `c` already present in `busy`; empty when `c` fits into the layer. */
export function busyChannels(busy: ReadonlySet<number>, c: Comparator): number[] {
    return [c.a, c.b].filter((ch) => busy.has(ch));
}

export interface LayerProblem {
    readonly kind: "invalid" | "conflict";
    /** What is wrong, without naming the comparator, e.g. "uses a channel outside 0..3". */
    readonly reason: string;
    /** The reason with the comparator named, e.g. "comparator 0-9 uses a channel outside 0..3". */
    readonly message: string;
}

/**
 * Check one comparator against the network rules and the channels already
 * used in its layer. Returns null and marks its channels busy when it fits.
 */
export function admitComparator(c: Comparator, n: number, busy: Set<number>): LayerProblem | null {
    const problem = (kind: LayerProblem["kind"], reason: string): LayerProblem => ({
        kind,
        reason,
        message: `comparator ${c.a}-${c.b} ${reason}`,
    });
    const invalid = comparatorReason(c, n);
    if (invalid !== null) {
        return problem("invalid", invalid);
    }
    const taken = busyChannels(busy, c);
    if (taken.length > 0) {
        const channels = `${taken.length === 1 ? "channel" : "channels"} ${taken.join(" and ")}`;
        return problem("conflict", `reuses ${channels}, already compared in this timestep`);
    }
    busy.add(c.a).add(c.b);
    return null;
}

/** True when the layer lists its comparators by upper channel. */
export function isCanonicalLayer(l: Layer): boolean {
    return l.every((c, i) => i === 0 || (l[i - 1]?.a ?? -1) < c.a);
}

/** Canonical order of comparators within a layer: by upper channel. */
export function sortLayer(l: Layer): Comparator[] {
    return l.toSorted((x, y) => x.a - y.a);
}

/** Describe every rule the network breaks; an empty list means it is valid. */
export function validateNetwork(net: Network): string[] {
    if (!isValidChannelCount(net.n)) {
        return [`number of channels must be an integer in 1..${MAX_CHANNELS}`];
    }
    const errors: string[] = [];
    if (net.layers.length > MAX_LAYERS) {
        errors.push(`at most ${MAX_LAYERS} timesteps are supported`);
    }
    net.layers.forEach((l, t) => {
        const busy = new Set<number>();
        for (const c of l) {
            const problem = admitComparator(c, net.n, busy);
            if (problem !== null) {
                errors.push(`timestep ${t}: ${problem.message}`);
            }
        }
        if (!isCanonicalLayer(l)) {
            errors.push(`timestep ${t}: comparators are not ordered by upper channel (see sortLayer)`);
        }
    });
    return errors;
}

function assertTimestep(net: Network, t: number): void {
    if (!Number.isInteger(t) || t < 0 || t >= net.layers.length) {
        throw new RangeError(`timestep ${t} does not exist`);
    }
}

function assertComparator(c: Comparator, n: number): void {
    const error = comparatorError(c, n);
    if (error !== null) {
        throw new RangeError(error);
    }
}

const sameComparator = (x: Comparator, y: Comparator): boolean => x.a === y.a && x.b === y.b && x.dir === y.dir;

// --- Editing (pure: every function returns a new network) ---

/**
 * Place a comparator into timestep `t`. Comparators in that timestep sharing
 * a channel with it are removed (a channel holds at most one comparator per
 * timestep); they are returned so the UI can warn and offer undo. Placing a
 * comparator that is already there changes nothing.
 */
export function placeComparator(net: Network, t: number, c: Comparator): { network: Network; replaced: Comparator[] } {
    assertTimestep(net, t);
    assertComparator(c, net.n);
    const target = net.layers[t] ?? [];
    if (target.some((x) => sameComparator(x, c))) {
        return { network: net, replaced: [] };
    }
    const channels = new Set([c.a, c.b]);
    const replaced = target.filter((x) => busyChannels(channels, x).length > 0);
    const kept = target.filter((x) => !replaced.includes(x));
    const layers = net.layers.map((l, i): Layer => (i === t ? sortLayer([...kept, c]) : l));
    return { network: { n: net.n, layers }, replaced };
}

/** Remove the comparator touching `channel` in timestep `t`, if any. */
export function removeComparatorAt(net: Network, t: number, channel: number): Network {
    assertTimestep(net, t);
    const layers = net.layers.map((l, i): Layer => (i === t ? l.filter((c) => c.a !== channel && c.b !== channel) : l));
    return { n: net.n, layers };
}

/** Set the number of timesteps, padding with empty layers or cutting from the end. */
export function resizeLayers(net: Network, timesteps: number): { network: Network; dropped: number } {
    if (!Number.isInteger(timesteps) || timesteps < 0 || timesteps > MAX_LAYERS) {
        throw new RangeError(`number of timesteps must be an integer in 0..${MAX_LAYERS}`);
    }
    const kept = net.layers.slice(0, timesteps);
    const dropped = size(net) - size({ n: net.n, layers: kept });
    const padding: Layer[] = Array.from({ length: timesteps - kept.length }, () => []);
    return { network: { n: net.n, layers: [...kept, ...padding] }, dropped };
}

/** Clamp a step to 0..(number of timesteps); anything that is not a number becomes 0. */
export function clampStep(net: Network, step: number): number {
    if (Number.isNaN(step)) {
        return 0;
    }
    return Math.max(0, Math.min(net.layers.length, Math.trunc(step)));
}

// --- Values ---

/** Apply one comparator to a value array in place; returns true when it swapped. */
export function applyComparator(values: number[], c: Comparator): boolean {
    const x = values[c.a];
    const y = values[c.b];
    if (x === undefined || y === undefined) {
        throw new RangeError(`comparator ${c.a}-${c.b} is outside the value array`);
    }
    const swap = c.dir === "asc" ? x > y : x < y;
    if (swap) {
        values[c.a] = y;
        values[c.b] = x;
    }
    return swap;
}

/** True when the values are in non-decreasing order. */
export function isSorted(values: readonly number[]): boolean {
    return values.every((value, i) => i === 0 || (values[i - 1] ?? value) <= value);
}

/** The start values when every channel has one, otherwise null. */
export function completeValues(values: readonly (number | null)[]): number[] | null {
    const complete = values.filter((v): v is number => v !== null);
    return complete.length === values.length ? complete : null;
}
