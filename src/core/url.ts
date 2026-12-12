/**
 * URL query format for shareable visualizations, readable and editable by hand:
 *
 *   ?n=4&t=3&v=5,3,,1&c=0-1.2-3_0-2.1-3_1-2&s=2
 *
 * - n: number of channels
 * - t: number of timesteps (defaults to the number of layers in c, or 4 without c)
 * - v: start values per channel, unsigned integers; an empty entry means "missing";
 *      with n channels, an empty (n+1)-th entry, i.e. a comma after the last value, is ignored
 * - c: comparators; "_" separates timesteps, "." comparators, "x-y" sends the
 *      minimum to channel x and the maximum to y (x > y is a descending comparator)
 * - s: current step, 0..t (number of timesteps already applied); larger values are clamped to t
 */
import { admitComparator, MAX_CHANNELS, MAX_LAYERS, sortLayer } from "./network";
import type { Comparator, Layer, Network } from "./types";

export interface VizState {
    readonly network: Network;
    /** Start value per channel; `null` while the user has not set it. */
    readonly values: readonly (number | null)[];
    readonly step: number;
}

export interface DecodeResult {
    readonly state: VizState;
    /** Problems found in the query, each reported once; the offending parts were ignored. */
    readonly errors: readonly string[];
}

export const DEFAULT_CHANNELS = 4;
export const DEFAULT_TIMESTEPS = 4;

const UINT = /^\d+$/;

const plural = (count: number, singular: string, pluralForm = `${singular}s`): string =>
    `${count} ${count === 1 ? singular : pluralForm}`;
const COMPARATOR = /^(\d+)-(\d+)$/;

function parseInteger(raw: string | null, name: string, min: number, max: number, errors: string[]): number | null {
    if (raw === null || raw === "") {
        return null;
    }
    if (!UINT.test(raw) || Number(raw) < min || Number(raw) > max) {
        const range = max === Number.MAX_SAFE_INTEGER ? `≥ ${min}` : `in ${min}..${max}`;
        errors.push(`${name}=${raw} must be an integer ${range}`);
        return null;
    }
    return Number(raw);
}

/** "x-y": minimum to x, maximum to y. */
function parseComparator(raw: string): Comparator | null {
    const match = COMPARATOR.exec(raw);
    if (match === null) {
        return null;
    }
    const x = Number(match[1]);
    const y = Number(match[2]);
    return x <= y ? { a: x, b: y, dir: "asc" } : { a: y, b: x, dir: "desc" };
}

function formatComparator(c: Comparator): string {
    return c.dir === "asc" ? `${c.a}-${c.b}` : `${c.b}-${c.a}`;
}

/** Parse at most `limit` timesteps; anything beyond is reported and not parsed at all. */
function parseLayers(raw: string | null, n: number, limit: number, errors: string[]): Layer[] {
    if (raw === null || raw === "") {
        return [];
    }
    const parts = raw.split("_", limit + 1);
    if (parts.length > limit) {
        errors.push(`c has more than ${plural(limit, "timestep")}; the rest is ignored`);
        parts.length = limit;
    }
    return parts.map((part, t) => {
        const result: Comparator[] = [];
        const busy = new Set<number>();
        for (const token of part.split(".").filter((s) => s !== "")) {
            const c = parseComparator(token);
            if (c === null) {
                errors.push(`timestep ${t}: "${token}" is not a comparator like 0-1`);
                continue;
            }
            const problem = admitComparator(c, n, busy);
            if (problem !== null) {
                // Quote the token as typed: "3-1" is a descending comparator, not 1-3.
                errors.push(`timestep ${t}: "${token}" ${problem.reason}; ignored`);
                continue;
            }
            result.push(c);
        }
        return sortLayer(result);
    });
}

function parseValues(raw: string | null, n: number, errors: string[]): (number | null)[] {
    const values: (number | null)[] = Array.from({ length: n }, () => null);
    if (raw === null || raw === "") {
        return values;
    }
    const parts = raw.split(",");
    if (parts.length === n + 1 && parts.at(-1) === "") {
        parts.pop();
    }
    if (parts.length > n) {
        errors.push(
            `v has ${plural(parts.length, "entry", "entries")} but only ${plural(n, "channel")}; extra values ignored`,
        );
    }
    parts.slice(0, n).forEach((part, i) => {
        if (part === "") {
            return;
        }
        if (!UINT.test(part) || !Number.isSafeInteger(Number(part))) {
            errors.push(`v: "${part}" on channel ${i} is not an unsigned integer`);
            return;
        }
        values[i] = Number(part);
    });
    return values;
}

export function decodeState(search: string | URLSearchParams): DecodeResult {
    const params = typeof search === "string" ? new URLSearchParams(search) : search;
    const errors: string[] = [];

    const n = parseInteger(params.get("n"), "n", 1, MAX_CHANNELS, errors) ?? DEFAULT_CHANNELS;
    const tParam = parseInteger(params.get("t"), "t", 0, MAX_LAYERS, errors);
    const layers = parseLayers(params.get("c"), n, tParam ?? MAX_LAYERS, errors);
    const t = tParam ?? (layers.length > 0 ? layers.length : DEFAULT_TIMESTEPS);
    while (layers.length < t) {
        layers.push([]);
    }

    const values = parseValues(params.get("v"), n, errors);
    const rawStep = parseInteger(params.get("s"), "s", 0, Number.MAX_SAFE_INTEGER, errors) ?? 0;
    if (rawStep > t) {
        errors.push(`s=${rawStep} is beyond the last timestep; showing step ${t}`);
    }
    const step = Math.min(rawStep, t);

    return { state: { network: { n, layers }, values, step }, errors: [...new Set(errors)] };
}

export function encodeLayers(layers: readonly Layer[]): string {
    return layers.map((l) => sortLayer(l).map(formatComparator).join(".")).join("_");
}

export function encodeState(state: VizState): string {
    if (state.values.length !== state.network.n) {
        throw new RangeError(`expected ${state.network.n} values, got ${state.values.length}`);
    }
    const params = new URLSearchParams();
    params.set("n", String(state.network.n));
    params.set("t", String(state.network.layers.length));
    if (state.values.some((v) => v !== null)) {
        params.set("v", state.values.map((v) => (v === null ? "" : String(v))).join(","));
    }
    if (state.network.layers.some((l) => l.length > 0)) {
        params.set("c", encodeLayers(state.network.layers));
    }
    if (state.step > 0) {
        params.set("s", String(state.step));
    }
    // URLSearchParams percent-encodes commas; keep them literal so links stay readable.
    return params.toString().replace(/%2C/g, ",");
}
