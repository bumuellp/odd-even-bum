import { admitComparator, isValidChannelCount, MAX_CHANNELS, sortLayer } from "./network";
import type { Comparator, Direction, Layer, Network, Op, OpGenerator } from "./types";

/** Thrown when a comparator reuses a channel that is already busy in the current layer. */
export class LayerConflictError extends Error {
    constructor(
        readonly comparator: Comparator,
        readonly layerIndex: number,
        reason: string,
    ) {
        super(`timestep ${layerIndex}: ${reason}; yield layer() first`);
        this.name = "LayerConflictError";
    }
}

/**
 * Comparator between channels `x` and `y`. The argument order does not
 * matter: the direction alone decides where the minimum goes. With "asc" (the
 * default) the minimum ends on the lower-numbered (upper) channel, with
 * "desc" the maximum does.
 *
 * Note the difference to the URL notation, where order matters: "3-1" sends
 * the minimum to channel 3, i.e. it is cmp(1, 3, "desc").
 */
export function cmp(x: number, y: number, dir: Direction = "asc"): Op {
    if (x === y) {
        throw new RangeError(`a comparator needs two different channels, got ${x}-${y}`);
    }
    return { kind: "cmp", a: Math.min(x, y), b: Math.max(x, y), dir };
}

/** Close the current layer. */
export function layer(): Op {
    return { kind: "layer" };
}

/** Describe the next steps; `region` points at a `// @region <name>` marker. */
export function note(text: string, region?: string): Op {
    return region === undefined ? { kind: "note", text } : { kind: "note", text, region };
}

/**
 * Build a network from an algorithm's operations.
 *
 * Comparators join the current layer until `layer()` closes it. Closing an
 * empty layer does nothing, so `layer()` may be yielded freely. Every
 * comparator is checked against the network rules (RangeError) and against
 * the channels already used in its layer (LayerConflictError).
 */
export function collect(n: number, ops: Iterable<Op>): Network {
    if (!isValidChannelCount(n)) {
        throw new RangeError(`number of channels must be an integer in 1..${MAX_CHANNELS}, got ${n}`);
    }
    const layers: Layer[] = [];
    let current: Comparator[] = [];
    let busy = new Set<number>();

    const close = (): void => {
        if (current.length > 0) {
            layers.push(sortLayer(current));
            current = [];
            busy = new Set();
        }
    };

    for (const op of ops) {
        if (op.kind === "layer") {
            close();
        } else if (op.kind === "cmp") {
            const c: Comparator = { a: op.a, b: op.b, dir: op.dir };
            const problem = admitComparator(c, n, busy);
            if (problem?.kind === "invalid") {
                throw new RangeError(problem.message);
            }
            if (problem?.kind === "conflict") {
                throw new LayerConflictError(c, layers.length, problem.message);
            }
            current.push(c);
        }
    }
    close();
    return { n, layers };
}

/** Run an algorithm generator and collect its network. */
export function build(n: number, algorithm: (n: number) => OpGenerator): Network {
    return collect(n, algorithm(n));
}
