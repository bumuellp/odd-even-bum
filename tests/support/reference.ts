/**
 * Reference checks the tests compare against: plain brute force over all 0-1
 * inputs, kept simple so they are easy to trust.
 *
 * Spoiler warning: zeroOneInputs + isSorted is close to a solution of the
 * verifyZeroOne kata. Write yours before reading this file.
 */
import fc from "fast-check";
import { run } from "../../src/core/evaluate";
import { applyComparator, isSorted, sortLayer } from "../../src/core/network";
import type { Comparator, Layer, Network } from "../../src/core/types";

/** Smallest valid network: used to probe whether a stub is implemented. */
export const PROBE_NETWORK: Network = { n: 2, layers: [[{ a: 0, b: 1, dir: "asc" }]] };

export function* zeroOneInputs(n: number): Generator<number[]> {
    for (let bits = 0; bits < 2 ** n; bits++) {
        yield Array.from({ length: n }, (_, i) => (bits >> i) & 1);
    }
}

export function sortsEveryInput(net: Network): boolean {
    for (const input of zeroOneInputs(net.n)) {
        if (!isSorted(run(net, input))) {
            return false;
        }
    }
    return true;
}

/** True when both networks give the same outputs on `channels` for every 0-1 input. */
export function sameOutputs(x: Network, y: Network, channels?: readonly number[]): boolean {
    const watch = channels ?? Array.from({ length: x.n }, (_, i) => i);
    for (const input of zeroOneInputs(x.n)) {
        const ox = run(x, input);
        const oy = run(y, input);
        if (watch.some((ch) => ox[ch] !== oy[ch])) {
            return false;
        }
    }
    return true;
}

/** True when comparator `index` of timestep `t` exchanges values for some 0-1 input. */
export function swapsForSomeInput(net: Network, t: number, index: number): boolean {
    for (const input of zeroOneInputs(net.n)) {
        const values = [...input];
        for (let lt = 0; lt < t; lt++) {
            for (const c of net.layers[lt] ?? []) {
                applyComparator(values, c);
            }
        }
        const target = net.layers[t]?.[index];
        if (target !== undefined && applyComparator(values, target)) {
            return true;
        }
    }
    return false;
}

export function comparators(net: Network): Comparator[] {
    return net.layers.flat();
}

/** The first `count` comparators (in timestep order), one per timestep. */
export function firstComparators(net: Network, count: number): Network {
    return {
        n: net.n,
        layers: comparators(net)
            .slice(0, count)
            .map((c): Layer => [c]),
    };
}

/** True when `channels` hold non-decreasing values after `net`, for every 0-1 input. */
export function sortsChannels(net: Network, channels: readonly number[]): boolean {
    for (const input of zeroOneInputs(net.n)) {
        const out = run(net, input);
        if (!isSorted(channels.map((ch) => out[ch] ?? 0))) {
            return false;
        }
    }
    return true;
}

/** Comparators as sorted strings, to compare networks independent of layering. */
export function comparatorMultiset(net: Network): string[] {
    return comparators(net)
        .map((c) => `${c.a}-${c.b}-${c.dir}`)
        .toSorted();
}

/** One comparator per timestep, in the given order. */
export function sequential(n: number, pairs: readonly (readonly [number, number])[]): Network {
    return { n, layers: pairs.map(([a, b]): Layer => [{ a, b, dir: "asc" }]) };
}

/**
 * Exchange sort over all pairs (i, j), i < j, one comparator per timestep.
 * Sorts every input; not one of the katas, so tests may use it as a large
 * known sorting network.
 */
export function allPairsSorter(n: number): Network {
    const pairs: [number, number][] = [];
    for (let i = 0; i < n; i++) {
        for (let j = i + 1; j < n; j++) {
            pairs.push([i, j]);
        }
    }
    return sequential(n, pairs);
}

/** Random valid networks (channel-disjoint layers in canonical order, optional descending comparators). */
export function arbitraryNetwork(
    opts: { minN?: number; maxN?: number; minLayers?: number; maxLayers?: number; desc?: boolean } = {},
) {
    const { minN = 1, maxN = 7, minLayers = 1, maxLayers = 10, desc = false } = opts;
    return fc.integer({ min: minN, max: maxN }).chain((n) =>
        fc
            .array(fc.array(fc.tuple(fc.nat(n - 1), fc.nat(n - 1), fc.boolean()), { maxLength: n }), {
                minLength: minLayers,
                maxLength: maxLayers,
            })
            .map((rawLayers): Network => {
                const layers = rawLayers.map((raw): Layer => {
                    const used = new Set<number>();
                    const l: Comparator[] = [];
                    for (const [x, y, d] of raw) {
                        if (n < 2 || x === y || used.has(x) || used.has(y)) {
                            continue;
                        }
                        used.add(x).add(y);
                        l.push({ a: Math.min(x, y), b: Math.max(x, y), dir: desc && d ? "desc" : "asc" });
                    }
                    return sortLayer(l);
                });
                return { n, layers };
            }),
    );
}
