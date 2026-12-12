<script lang="ts">
    import { onDestroy, onMount } from "svelte";
    import { networkGeometry } from "../core/layout";
    import { clampStep, comparisonLowerBound, depth, size } from "../core/network";
    import { decodeState, encodeState, type VizState } from "../core/url";
    import { spanGroupsIn, STEP_HIGHLIGHT } from "./spanColors";
    import { buildView } from "./view";

    const NAV_KEYS = "ArrowLeft ArrowRight Home End";
    /** Line styles and markers, explained next to the colour legend. */
    const STYLE_LEGEND = [
        { state: "swapped", square: false, label: "applied, values swapped" },
        { state: "kept", square: false, label: "applied, values kept" },
        { state: "future", square: false, label: "not applied yet" },
        { state: "swapped", square: true, label: "square end: larger value goes up (descending)" },
    ] as const;
    /** Delay before the URL follows the step; browsers limit how often history may change. */
    const URL_WRITE_DELAY_MS = 250;

    /** null until the URL has been read, so shared links never flash the default network. */
    let viz = $state<VizState | null>(null);
    /** Problems in the link as it was opened; cleared once the URL is rewritten in canonical form. */
    let linkErrors = $state<readonly string[]>([]);
    let root = $state<HTMLElement | null>(null);
    let urlTimer: ReturnType<typeof setTimeout> | undefined;

    onMount(() => {
        const decoded = decodeState(window.location.search);
        viz = decoded.state;
        linkErrors = decoded.errors;
    });

    onDestroy(() => clearTimeout(urlTimer));

    function writeUrl(): void {
        if (viz === null) {
            return;
        }
        const { pathname, hash } = window.location;
        try {
            window.history.replaceState(null, "", `${pathname}?${encodeState(viz)}${hash}`);
            linkErrors = [];
        } catch {
            // Rate-limited by the browser: the next step change writes the URL again.
        }
    }

    function setStep(step: number): void {
        if (viz === null) {
            return;
        }
        const next = clampStep(viz.network, step);
        if (next === viz.step) {
            return;
        }
        viz = { ...viz, step: next };
        clearTimeout(urlTimer);
        urlTimer = setTimeout(writeUrl, URL_WRITE_DELAY_MS);
    }

    const stepBy = (delta: number): void => setStep((viz?.step ?? 0) + delta);
    const stepToEnd = (): void => setStep(viz?.network.layers.length ?? 0);

    function isTextInput(target: EventTarget | null): boolean {
        return (
            target instanceof HTMLElement &&
            (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName))
        );
    }

    /** Keyboard stepping while focus is inside the visualizer; browser shortcuts and inputs keep their keys. */
    function onKey(event: KeyboardEvent): void {
        const focused = event.target instanceof Node && root?.contains(event.target) === true;
        if (!focused || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || isTextInput(event.target)) {
            return;
        }
        const actions: Record<string, () => void> = {
            ArrowLeft: () => stepBy(-1),
            ArrowRight: () => stepBy(1),
            Home: () => setStep(0),
            End: stepToEnd,
        };
        const action = actions[event.key];
        if (action !== undefined) {
            event.preventDefault();
            action();
        }
    }

    const view = $derived(viz === null ? null : buildView(viz));
    const valueDigits = $derived(
        viz === null ? 0 : Math.max(0, ...viz.values.map((v) => (v === null ? 0 : String(v).length))),
    );
    const geometry = $derived(viz === null ? null : networkGeometry(viz.network, undefined, valueDigits));
    const channels = $derived(viz === null ? [] : Array.from({ length: viz.network.n }, (_, i) => i));
    const legend = $derived(viz === null ? [] : spanGroupsIn(viz.network));
</script>

<svelte:window onkeydown={onKey} />

{#if viz === null || view === null || geometry === null}
    <p class="loading" data-loading>Loading network…</p>
{:else}
    {@const net = viz.network}
    {@const last = net.layers.length}
    {@const marker = geometry.spacing.marker}
    <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
    <section
        class="viz"
        aria-label="Sorting network visualizer"
        aria-keyshortcuts={NAV_KEYS}
        tabindex="0"
        bind:this={root}
    >
        {#if linkErrors.length > 0}
            <ul class="errors" aria-label="Problems in the link">
                {#each linkErrors as error, i (i)}
                    <li>{error}</li>
                {/each}
            </ul>
        {/if}

        <div class="controls">
            <button aria-label="Jump to start" aria-disabled={viz.step === 0} onclick={() => setStep(0)}>⏮</button>
            <button aria-label="Previous step" aria-disabled={viz.step === 0} onclick={() => stepBy(-1)}>◀</button>
            <input
                type="range"
                min="0"
                max={last}
                value={viz.step}
                oninput={(e) => setStep(Number(e.currentTarget.value))}
                aria-label="Current step"
            />
            <button aria-label="Next step" aria-disabled={viz.step === last} onclick={() => stepBy(1)}>▶</button>
            <button aria-label="Jump to end" aria-disabled={viz.step === last} onclick={stepToEnd}>⏭</button>
            <span class="step" aria-hidden="true">step {viz.step} / {last}</span>
        </div>
        <p class="sr-only" aria-live="polite">Step {viz.step} of {last}. Result: {view.resultText}.</p>

        <dl class="stats">
            <div>
                <dt>Channels</dt>
                <dd>{net.n}</dd>
            </div>
            <div>
                <dt>Depth</dt>
                <dd>{depth(net)}</dd>
            </div>
            <div>
                <dt>Comparators</dt>
                <dd>{size(net)}</dd>
            </div>
            <div>
                <dt>Lower bound ⌈log₂ n!⌉</dt>
                <dd>{comparisonLowerBound(net.n)}</dd>
            </div>
            <div>
                <dt>Result</dt>
                <dd class:ok={view.sorted} class:bad={view.output !== null && !view.sorted}>
                    {view.resultText}{#if view.output !== null}<span aria-hidden="true">
                            {view.sorted ? " ✓" : " ✗"}
                        </span>{/if}
                </dd>
            </div>
        </dl>

        {#if legend.length > 0}
            <div class="legend">
                <ul aria-label="Comparator colours by span">
                    {#each legend as g (g.index)}
                        <li><span class="swatch" style="--color: {g.color}" aria-hidden="true"></span>{g.label}</li>
                    {/each}
                </ul>
                <ul aria-label="Comparator styles">
                    {#each STYLE_LEGEND as entry (entry.label)}
                        <li>
                            <svg class="key" viewBox="0 0 20 16" width="20" height="16" aria-hidden="true">
                                <g class="comparator {entry.state}">
                                    <line x1="4" x2="16" y1="8" y2="8" />
                                    <circle cx="4" cy="8" r="3" />
                                    {#if entry.square}
                                        <rect x="13" y="5" width="6" height="6" />
                                    {:else}
                                        <circle cx="16" cy="8" r="3" />
                                    {/if}
                                </g>
                            </svg>{entry.label}
                        </li>
                    {/each}
                </ul>
            </div>
        {/if}

        <svg
            viewBox="0 0 {geometry.width} {geometry.height}"
            width={geometry.width}
            height={geometry.height}
            aria-hidden="true"
        >
            {#if viz.step > 0}
                {@const box = geometry.highlight(viz.step - 1)}
                <rect
                    class="current"
                    x={box.x}
                    y={box.y}
                    width={box.width}
                    height={box.height}
                    fill={STEP_HIGHLIGHT.fill}
                    opacity={STEP_HIGHLIGHT.opacity}
                />
            {/if}

            {#each channels as channel (channel)}
                <line
                    class="wire"
                    x1={geometry.wireStart}
                    x2={geometry.wireEnd}
                    y1={geometry.channelY(channel)}
                    y2={geometry.channelY(channel)}
                />
                <text class="label" x={geometry.labelX} y={geometry.channelY(channel)}>{channel}</text>
            {/each}

            {#each view.comparators as l, t (t)}
                {#each l as { comparator: c, color, state }, i (`${c.a}-${c.b}`)}
                    {@const x = geometry.comparatorX(t, i)}
                    <g class="comparator {state}" style="--color: {color}">
                        <line x1={x} x2={x} y1={geometry.channelY(c.a)} y2={geometry.channelY(c.b)} />
                        <circle cx={x} cy={geometry.channelY(c.a)} r={marker} />
                        {#if c.dir === "asc"}
                            <circle cx={x} cy={geometry.channelY(c.b)} r={marker} />
                        {:else}
                            <rect
                                x={x - marker}
                                y={geometry.channelY(c.b) - marker}
                                width={2 * marker}
                                height={2 * marker}
                            />
                        {/if}
                    </g>
                {/each}
            {/each}

            {#each view.columns as column (column.t)}
                {#each column.values as value, channel (channel)}
                    {@const at = geometry.valueAt(column.t, channel)}
                    <text
                        class="value"
                        class:missing={value === null}
                        class:sorted={column.isOutput && view.sorted}
                        class:unsorted={column.isOutput && !view.sorted}
                        x={at.x}
                        y={at.y}
                    >
                        {value ?? "?"}
                    </text>
                {/each}
            {/each}
            {#if view.showVerdict}
                <text
                    class="verdict"
                    class:sorted={view.sorted}
                    class:unsorted={!view.sorted}
                    x={geometry.verdict.x}
                    y={geometry.verdict.y}
                >
                    {view.sorted ? "✓" : "✗"}
                </text>
            {/if}
        </svg>

        <div class="sr-only">
            <h2>Timesteps</h2>
            <ol>
                {#each view.timesteps as text, t (t)}
                    <li>{text}</li>
                {/each}
            </ol>
            {#if view.current !== null}
                <table>
                    <caption>Values per channel at step {viz.step}</caption>
                    <thead>
                        <tr><th scope="col">Channel</th><th scope="col">Start</th><th scope="col">Now</th></tr>
                    </thead>
                    <tbody>
                        {#each channels as channel (channel)}
                            <tr>
                                <th scope="row">{channel}</th><td>{viz.values[channel]}</td><td>
                                    {view.current[channel]}
                                </td>
                            </tr>
                        {/each}
                    </tbody>
                </table>
            {/if}
        </div>
    </section>
{/if}

<style>
    .viz {
        display: grid;
        gap: 1rem;
    }
    .viz:focus-visible {
        outline: 2px solid #1d4ed8;
        outline-offset: 4px;
    }
    .loading {
        color: #4b5563;
    }
    .controls {
        display: flex;
        align-items: center;
        gap: 0.5rem;
    }
    .controls input {
        flex: 1;
        max-width: 24rem;
    }
    .controls button[aria-disabled="true"] {
        opacity: 0.45;
        cursor: default;
    }
    .step {
        font-variant-numeric: tabular-nums;
        color: #4b5563;
    }
    .stats {
        display: flex;
        flex-wrap: wrap;
        gap: 1.5rem;
        margin: 0;
    }
    .stats dt {
        font-size: 0.75rem;
        color: #4b5563;
    }
    .stats dd {
        margin: 0;
        font-weight: 600;
    }
    .ok {
        color: #047857;
    }
    .bad {
        color: #b91c1c;
    }
    .legend {
        display: grid;
        gap: 0.35rem;
        font-size: 0.8rem;
        color: #4b5563;
    }
    .legend ul {
        display: flex;
        flex-wrap: wrap;
        gap: 1rem;
        margin: 0;
        padding: 0;
        list-style: none;
    }
    .legend li {
        display: flex;
        align-items: center;
        gap: 0.35rem;
    }
    .key {
        --color: #4b5563;
    }
    .key .comparator line {
        stroke-width: 2;
    }
    .swatch {
        width: 1.25rem;
        height: 3px;
        background: var(--color);
    }
    .errors {
        background: #fef3c7;
        border-left: 4px solid #b45309;
        margin: 0;
        padding: 0.5rem 0.5rem 0.5rem 1.75rem;
    }
    .sr-only {
        position: absolute;
        width: 1px;
        height: 1px;
        overflow: hidden;
        clip-path: inset(50%);
        white-space: nowrap;
    }
    svg {
        max-width: 100%;
        height: auto;
        overflow: visible;
    }
    .wire {
        stroke: #6b7280;
        stroke-width: 1.5;
    }
    .label {
        font-size: 12px;
        fill: #4b5563;
        dominant-baseline: middle;
    }
    .current {
        rx: 6px;
    }
    .comparator line {
        stroke: var(--color);
        stroke-width: 3;
    }
    .comparator circle,
    .comparator rect {
        fill: var(--color);
        stroke: var(--color);
        stroke-width: 2;
    }
    /* Not applied yet: full colour (contrast), thinner line and hollow markers. */
    .comparator.future line {
        stroke-width: 1.5;
    }
    .comparator.future circle,
    .comparator.future rect {
        fill: #fff;
    }
    /* Applied without exchanging its values. */
    .comparator.kept line {
        stroke-dasharray: 4 3;
    }
    .value,
    .verdict {
        font-size: 11px;
        text-anchor: middle;
        fill: #111827;
        font-variant-numeric: tabular-nums;
    }
    .verdict {
        font-size: 16px;
    }
    .value.missing {
        fill: #b45309;
        font-weight: 700;
    }
    .sorted {
        fill: #047857;
        font-weight: 700;
    }
    .unsorted {
        fill: #b91c1c;
        font-weight: 700;
    }
</style>
