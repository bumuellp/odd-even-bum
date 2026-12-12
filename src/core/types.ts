/**
 * Core data model of a sorting network.
 *
 * Channels are numbered 0..n-1 from top to bottom. A network is a sequence of
 * layers (timesteps); all comparators of one layer act at the same time, so a
 * channel takes part in at most one comparator per layer.
 */

/** "asc": the minimum goes to the upper channel `a`; "desc": the maximum does. */
export type Direction = "asc" | "desc";

/** Compares channels `a` and `b`, with `a < b` (upper channel first). */
export interface Comparator {
    readonly a: number;
    readonly b: number;
    readonly dir: Direction;
}

/**
 * Comparators acting at the same time; their channels are pairwise disjoint.
 * Canonical order: by upper channel `a` (see sortLayer). Functions that build
 * layers (collect, decodeState, the editing helpers) return them in this order.
 */
export type Layer = readonly Comparator[];

export interface Network {
    /** Number of channels. */
    readonly n: number;
    /** Layers (timesteps) in order; a layer may be empty. */
    readonly layers: readonly Layer[];
}

/**
 * Operations yielded by algorithm generators; `collect` turns them into a Network.
 *
 * - `cmp`: add a comparator to the current layer.
 * - `layer`: close the current layer; following comparators start the next one.
 * - `note`: describe what happens next; `region` names a `// @region <name>`
 *   marker in the algorithm's source that the code panel highlights.
 */
export type Op =
    | { readonly kind: "cmp"; readonly a: number; readonly b: number; readonly dir: Direction }
    | { readonly kind: "layer" }
    | { readonly kind: "note"; readonly text: string; readonly region?: string };

/** An algorithm that builds a network by yielding operations. */
export type OpGenerator = Generator<Op, void, undefined>;

/** Result of checking whether a network sorts every input. */
export type VerifyResult =
    | { readonly sorts: true; readonly checked: number }
    | { readonly sorts: false; readonly checked: number; readonly counterexample: readonly number[] };
