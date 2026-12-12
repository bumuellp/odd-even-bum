/**
 * Registry of the algorithms. The tests check every entry and skip the specs
 * of entries whose code still throws NotImplemented (see isImplemented).
 * The planned preset buttons will be built from it.
 */
import { NotImplemented } from "./notImplemented";
import type { OpGenerator } from "../core/types";
import { bitonicSort } from "./generators/bitonicSort";
import { insertionSort } from "./generators/insertionSort";
import { mergeExchangeSort } from "./generators/mergeExchangeSort";
import { oddEvenMergeSort } from "./generators/oddEvenMergeSort";
import { oddEvenTranspositionSort } from "./generators/oddEvenTranspositionSort";
import { pairwiseSort } from "./generators/pairwiseSort";
import { selectionSort } from "./generators/selectionSort";

export { compact } from "./transforms/compact";
export { findRedundant } from "./transforms/findRedundant";
export { pruneToTopK } from "./transforms/pruneToTopK";
export { verifyBitsliced } from "./verify/verifyBitsliced";
export { verifyZeroOne } from "./verify/verifyZeroOne";

export interface SorterInfo {
    readonly id: SorterId;
    readonly name: string;
    /** "pow2": only defined for n a power of two. */
    readonly sizes: "any" | "pow2";
    readonly generate: (n: number) => OpGenerator;
}

export const SORTER_IDS = [
    "insertion",
    "selection",
    "oet",
    "merge-exchange",
    "odd-even-merge",
    "bitonic",
    "pairwise",
] as const;

export type SorterId = (typeof SORTER_IDS)[number];

/** Exactly one entry per SorterId, checked at compile time. */
const SORTERS = {
    insertion: { name: "Insertion sort", sizes: "any", generate: insertionSort },
    selection: { name: "Selection sort", sizes: "any", generate: selectionSort },
    oet: { name: "Odd-even transposition sort", sizes: "any", generate: oddEvenTranspositionSort },
    "merge-exchange": { name: "Batcher's merge exchange", sizes: "any", generate: mergeExchangeSort },
    "odd-even-merge": { name: "Odd-even merge sort", sizes: "pow2", generate: oddEvenMergeSort },
    bitonic: { name: "Bitonic sorter", sizes: "pow2", generate: bitonicSort },
    pairwise: { name: "Pairwise sorting network", sizes: "pow2", generate: pairwiseSort },
} satisfies Record<SorterId, Omit<SorterInfo, "id">>;

/** The registry entry of one sorter. */
export function sorter(id: SorterId): SorterInfo {
    return { id, ...SORTERS[id] };
}

export const sorters: readonly SorterInfo[] = SORTER_IDS.map(sorter);

export function isPowerOfTwo(n: number): boolean {
    return Number.isInteger(n) && n >= 1 && (n & (n - 1)) === 0;
}

function isIterable(value: unknown): value is Iterable<unknown> {
    return (
        value !== null &&
        typeof value === "object" &&
        typeof (value as { [Symbol.iterator]?: unknown })[Symbol.iterator] === "function"
    );
}

/** Calls `probe` and reports false only when it throws NotImplemented. */
export function isImplemented(probe: () => unknown): boolean {
    try {
        const result = probe();
        if (isIterable(result)) {
            for (const _ of result) {
                // Generators only run their body when iterated.
            }
        }
        return true;
    } catch (error) {
        return !(error instanceof NotImplemented);
    }
}
