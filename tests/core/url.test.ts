import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { decodeState, DEFAULT_CHANNELS, DEFAULT_TIMESTEPS, encodeState } from "../../src/core/url";
import { arbitraryNetwork } from "../support/reference";

describe("decodeState", () => {
    it("reads all parameters", () => {
        const { state, errors } = decodeState("?n=4&t=3&v=5,3,,1&c=0-1.2-3_3-0&s=2");
        expect(errors).toEqual([]);
        expect(state.network.n).toBe(4);
        expect(state.network.layers).toEqual([
            [
                { a: 0, b: 1, dir: "asc" },
                { a: 2, b: 3, dir: "asc" },
            ],
            [{ a: 0, b: 3, dir: "desc" }],
            [],
        ]);
        expect(state.values).toEqual([5, 3, null, 1]);
        expect(state.step).toBe(2);
    });

    it("uses defaults for an empty query", () => {
        const { state, errors } = decodeState("");
        expect(errors).toEqual([]);
        expect(state.network.n).toBe(DEFAULT_CHANNELS);
        expect(state.network.layers).toHaveLength(DEFAULT_TIMESTEPS);
        expect(state.values.every((v) => v === null)).toBe(true);
    });

    it("derives t from c", () => {
        expect(decodeState("n=3&c=0-1_1-2").state.network.layers).toHaveLength(2);
    });

    it("reports and drops invalid parts", () => {
        const { state, errors } = decodeState("n=3&c=0-1.1-2_0-7_x&v=1,-2,abc,4&s=9");
        expect(state.network.layers).toEqual([[{ a: 0, b: 1, dir: "asc" }], [], []]);
        expect(state.values).toEqual([1, null, null]);
        expect(state.step).toBe(3);
        expect(errors).toEqual([
            'timestep 0: "1-2" reuses channel 1, already compared in this timestep; ignored',
            'timestep 1: "0-7" uses a channel outside 0..2; ignored',
            'timestep 2: "x" is not a comparator like 0-1',
            "v has 4 entries but only 3 channels; extra values ignored",
            'v: "-2" on channel 1 is not an unsigned integer',
            'v: "abc" on channel 2 is not an unsigned integer',
            "s=9 is beyond the last timestep; showing step 3",
        ]);
    });

    it("quotes descending comparators as typed", () => {
        expect(decodeState("n=4&c=0-1.3-1_9-0").errors).toEqual([
            'timestep 0: "3-1" reuses channel 1, already compared in this timestep; ignored',
            'timestep 1: "9-0" uses a channel outside 0..3; ignored',
        ]);
    });

    it("accepts a single trailing comma in v", () => {
        const { state, errors } = decodeState("n=2&v=4,7,");
        expect(errors).toEqual([]);
        expect(state.values).toEqual([4, 7]);
    });

    it("stops parsing c at the timestep limit", () => {
        const { state, errors } = decodeState(`n=2&t=2&c=${"0-1_".repeat(100_000)}`);
        expect(state.network.layers).toHaveLength(2);
        expect(errors).toEqual(["c has more than 2 timesteps; the rest is ignored"]);
    });

    it("reports each problem once", () => {
        const { state, errors } = decodeState("n=4&c=0-1.0-1.0-1");
        expect(state.network.layers[0]).toEqual([{ a: 0, b: 1, dir: "asc" }]);
        expect(errors).toEqual([
            'timestep 0: "0-1" reuses channels 0 and 1, already compared in this timestep; ignored',
        ]);
    });

    it("returns layers in canonical order", () => {
        expect(decodeState("n=4&c=2-3.0-1").state.network.layers[0]?.map((c) => c.a)).toEqual([0, 2]);
    });

    it("rejects too many channels", () => {
        const { state, errors } = decodeState("n=99");
        expect(state.network.n).toBe(DEFAULT_CHANNELS);
        expect(errors).toEqual(["n=99 must be an integer in 1..32"]);
        expect(decodeState("n=2&s=-1").errors).toEqual(["s=-1 must be an integer ≥ 0"]);
    });

    it("cuts layers beyond t", () => {
        const { state, errors } = decodeState("n=2&t=1&c=0-1_0-1");
        expect(state.network.layers).toHaveLength(1);
        expect(errors).toEqual(["c has more than 1 timestep; the rest is ignored"]);
    });
});

describe("encodeState", () => {
    it("rejects a value list that does not match the channels", () => {
        const { state } = decodeState("n=2");
        expect(() => encodeState({ ...state, values: [1] })).toThrow(RangeError);
    });

    it("writes a readable query", () => {
        const { state } = decodeState("n=4&t=2&v=5,3,,1&c=0-1.2-3_3-0&s=1");
        expect(encodeState(state)).toBe("n=4&t=2&v=5,3,,1&c=0-1.2-3_3-0&s=1");
    });

    it("round-trips any valid state", () => {
        fc.assert(
            fc.property(
                arbitraryNetwork({ minN: 1, maxN: 12, minLayers: 0, desc: true }).chain((network) =>
                    fc.record({
                        network: fc.constant(network),
                        values: fc.array(fc.option(fc.maxSafeNat(), { nil: null }), {
                            minLength: network.n,
                            maxLength: network.n,
                        }),
                        step: fc.integer({ min: 0, max: network.layers.length }),
                    }),
                ),
                (state) => {
                    const decoded = decodeState(encodeState(state));
                    expect(decoded.errors).toEqual([]);
                    expect(decoded.state).toEqual(state);
                },
            ),
        );
    });
});
