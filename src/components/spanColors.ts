/**
 * Comparator colours by span (b - a), grouped by powers of two: 1, 2–3, 4–7,
 * 8–15 and 16+ (up to 31 with 32 channels). A comparator keeps its colour
 * wherever it sits, and the power-of-two spans of Batcher's and the bitonic
 * networks each get their own.
 */
import type { Comparator, Network } from "../core/types";

/**
 * One colour per span group, chosen to stay apart under protanopia,
 * deuteranopia and tritanopia as well (differing in hue and lightness), with at
 * least 3:1 contrast on white and on the step highlight. Checked by
 * tests/components/spanColors.test.ts.
 */
export const SPAN_COLORS = ["#1a88c6", "#5c4000", "#8e850b", "#a53f77", "#003f2e"] as const;

/** Background of the current timestep (drawn with this opacity over white). */
export const STEP_HIGHLIGHT = { fill: "#fde68a", opacity: 0.45 } as const;

export interface SpanGroup {
    /** Index into SPAN_COLORS. */
    readonly index: number;
    readonly color: string;
    /** Legend text, e.g. "span 1" or "span 4–7". */
    readonly label: string;
}

/** Group of a span: floor(log2(span)), capped at the last colour. */
function groupIndex(span: number): number {
    return Math.min(Math.floor(Math.log2(span)), SPAN_COLORS.length - 1);
}

function group(index: number): SpanGroup {
    const low = 2 ** index;
    const high = index === SPAN_COLORS.length - 1 ? null : 2 * low - 1;
    const range = high === null ? `${low}+` : low === high ? `${low}` : `${low}–${high}`;
    return { index, color: SPAN_COLORS[index] ?? SPAN_COLORS[0], label: `span ${range}` };
}

export function spanGroup(c: Comparator): SpanGroup {
    return group(groupIndex(c.b - c.a));
}

/** Groups that occur in the network, in ascending span order (for the legend). */
export function spanGroupsIn(net: Network): SpanGroup[] {
    const present = new Set(net.layers.flat().map((c) => groupIndex(c.b - c.a)));
    return [...present].toSorted((x, y) => x - y).map(group);
}
