import type { Layer, Network } from "./types";

export interface LayerLayout {
    /** Sub-column of each comparator of the layer, in the layer's order. */
    readonly columns: readonly number[];
    /** Number of sub-columns the layer needs (at least 1, so empty timesteps stay visible). */
    readonly width: number;
}

/**
 * Assign comparators of one layer to sub-columns so that no two comparators
 * whose vertical spans overlap share a column. Comparators are taken by upper
 * channel and each goes into the first column free at that point; for
 * intervals this greedy order uses the minimum number of columns.
 */
export function layoutLayer(l: Layer): LayerLayout {
    const order = l.map((c, i) => ({ c, i })).toSorted((p, q) => p.c.a - q.c.a);
    const columnEnds: number[] = [];
    const columns: number[] = Array.from({ length: l.length }, () => 0);
    for (const { c, i } of order) {
        let col = columnEnds.findIndex((end) => end < c.a);
        if (col === -1) {
            col = columnEnds.length;
            columnEnds.push(c.b);
        } else {
            columnEnds[col] = c.b;
        }
        columns[i] = col;
    }
    return { columns, width: Math.max(1, columnEnds.length) };
}

export function layoutNetwork(net: Network): LayerLayout[] {
    return net.layers.map(layoutLayer);
}

/** Spacing of the drawing, in SVG user units. */
export interface Spacing {
    /** Vertical distance between channels. */
    readonly row: number;
    /** Width of one sub-column. */
    readonly column: number;
    /** Minimum horizontal gap before every timestep and after the last one; values are shown in it. */
    readonly gap: number;
    /** Radius of the comparator end markers. */
    readonly marker: number;
    /** Approximate width of one digit of a value label. */
    readonly digit: number;
    /** Distance of channel labels left of the wires. */
    readonly labelInset: number;
    /** Distance of value labels above their wire. */
    readonly valueLift: number;
    readonly margin: { readonly top: number; readonly right: number; readonly bottom: number; readonly left: number };
}

export const DEFAULT_SPACING: Spacing = {
    row: 44,
    column: 26,
    gap: 30,
    marker: 5,
    digit: 7,
    labelInset: 40,
    valueLift: 9,
    margin: { top: 40, right: 64, bottom: 24, left: 64 },
};

export interface Point {
    readonly x: number;
    readonly y: number;
}

export interface Box extends Point {
    readonly width: number;
    readonly height: number;
}

export interface Geometry {
    readonly spacing: Spacing;
    readonly width: number;
    readonly height: number;
    /** Horizontal gap actually used (at least spacing.gap, wider for long values). */
    readonly gap: number;
    /** Wires run from wireStart to wireEnd. */
    readonly wireStart: number;
    readonly wireEnd: number;
    /** x of the channel labels. */
    readonly labelX: number;
    readonly layers: readonly LayerLayout[];
    /** y of a channel's wire. */
    channelY(channel: number): number;
    /** x of comparator `index` of timestep `t`. */
    comparatorX(t: number, index: number): number;
    /** Sub-columns of timestep `t`, without gaps. */
    layerBox(t: number): { readonly x: number; readonly width: number };
    /** Area highlighting timestep `t`, including half a gap on each side and all channels. */
    highlight(t: number): Box;
    /** x between timestep t-1 and t, where values before timestep t are shown (t = 0..layers). */
    boundaryX(t: number): number;
    /** Position of the value of `channel` before timestep `t` (t = layers: the output). */
    valueAt(t: number, channel: number): Point;
    /** Position of the sorted / not sorted mark above the outputs. */
    readonly verdict: Point;
}

function assertIndex(value: number, count: number, what: string): void {
    if (!Number.isInteger(value) || value < 0 || value >= count) {
        throw new RangeError(`${what} ${value} does not exist`);
    }
}

/**
 * Positions of everything in the network drawing. `valueDigits` is the
 * length of the longest value label; gaps widen so labels never reach a
 * comparator marker or a neighbouring label.
 */
export function networkGeometry(net: Network, spacing: Spacing = DEFAULT_SPACING, valueDigits = 0): Geometry {
    const layers = layoutNetwork(net);
    const { row, column, marker, margin } = spacing;
    const gap = Math.max(spacing.gap, valueDigits * spacing.digit + 2 * (marker + 3));
    const wireStart = margin.left;

    // x where each timestep's sub-columns start.
    const starts: number[] = [];
    let x = wireStart + gap;
    for (const l of layers) {
        starts.push(x);
        x += l.width * column + gap;
    }
    const wireEnd = x;

    const channelY = (channel: number): number => {
        assertIndex(channel, net.n, "channel");
        return margin.top + channel * row;
    };
    const layerBox = (t: number): { x: number; width: number } => {
        assertIndex(t, layers.length, "timestep");
        return { x: starts[t] ?? 0, width: (layers[t]?.width ?? 1) * column };
    };
    const boundaryX = (t: number): number => {
        assertIndex(t, layers.length + 1, "boundary");
        return (starts[t] ?? wireEnd) - gap / 2;
    };

    return {
        spacing,
        width: wireEnd + margin.right,
        height: margin.top + Math.max(0, net.n - 1) * row + margin.bottom,
        gap,
        wireStart,
        wireEnd,
        labelX: wireStart - spacing.labelInset,
        layers,
        channelY,
        comparatorX: (t, index) => {
            const box = layerBox(t);
            const columns = layers[t]?.columns ?? [];
            assertIndex(index, columns.length, "comparator");
            return box.x + (columns[index] ?? 0) * column + column / 2;
        },
        layerBox,
        highlight: (t) => {
            const box = layerBox(t);
            return { x: box.x - gap / 2, y: margin.top - row / 2, width: box.width + gap, height: net.n * row };
        },
        boundaryX,
        valueAt: (t, channel) => ({ x: boundaryX(t), y: channelY(channel) - spacing.valueLift }),
        verdict: { x: wireEnd - gap / 2, y: margin.top - row / 2 - spacing.valueLift },
    };
}
