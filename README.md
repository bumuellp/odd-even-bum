# odd-even-bum

[![CI](https://github.com/bumuellp/odd-even-bum/actions/workflows/ci.yml/badge.svg)](https://github.com/bumuellp/odd-even-bum/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

Interactive sorting network visualizer: step through a network timestep by timestep and watch the values move, with comparators coloured by span. Planned: classic constructions (insertion and selection networks, Batcher's merge exchange, odd-even merge sort, bitonic sorter, pairwise network) and transformations (minimum-time compaction, n-largest selection), with checks based on the zero-one principle, as presets and guided flows.

**Live:** https://bumuellp.github.io/odd-even-bum/

## Shareable links

The whole configuration lives in the URL query, so every link restores its network:

```
?n=4&t=3&v=8,3,5,1&c=0-1.2-3_0-2.1-3_1-2&s=2
```

| Parameter | Meaning                                                                                                                                                   |
| :-------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `n`       | Number of channels (1–32)                                                                                                                                 |
| `t`       | Number of timesteps (defaults to the timesteps in `c`, or 4 without `c`)                                                                                  |
| `v`       | Start value per channel, unsigned integers; an empty entry means missing (`5,,3`)                                                                         |
| `c`       | Comparators: `_` separates timesteps, `.` comparators; `x-y` sends the minimum to channel `x` and the maximum to `y` (`x > y` is a descending comparator) |
| `s`       | Current step: number of timesteps already applied (0–`t`)                                                                                                 |

## Development

```bash
npm ci
npm run dev         # local dev server
npm test            # unit and property tests (Vitest + fast-check)
npm run typecheck   # astro check + svelte-check + tsc
npm run lint        # oxlint, type-aware (tsgolint, TypeScript 7 engine), then a Prettier check
npm run build       # static site in dist/
```

Pre-commit hooks (formatting, secrets, Oxlint, type check, tests) come from [`cabumtain-hook`](https://github.com/bumuellp/cabumtain-hook):

```bash
pre-commit install --hook-type pre-commit --hook-type commit-msg
```

CI and the GitHub Pages deployment use the reusable workflows of [`lights-camera-bum-action`](https://github.com/bumuellp/lights-camera-bum-action); `main` deploys after pre-commit and Node CI pass.

## Algorithms (katas)

The algorithms in [`src/algorithms/`](src/algorithms/) start as stubs: each file states what its result must satisfy, and [`tests/algorithms/`](tests/algorithms/) checks exactly that. A stub's tests are skipped while it throws `NotImplemented` and run as soon as it returns something; the registry in [`src/algorithms/index.ts`](src/algorithms/index.ts) reports the same status (`isImplemented`) for the UI. Speed targets of the verifiers run separately with `npm run test:perf`.

Suggested order:

1. `generators/insertionSort.ts`, `generators/selectionSort.ts`
2. `generators/oddEvenTranspositionSort.ts`
3. `transforms/compact.ts` (minimum-time optimization: both networks above become the same triangle)
4. `verify/verifyZeroOne.ts`, then `verify/verifyBitsliced.ts`
5. `generators/mergeExchangeSort.ts` (Knuth's Algorithm M)
6. `generators/oddEvenMergeSort.ts`, `generators/bitonicSort.ts`, `generators/pairwiseSort.ts`
7. `transforms/pruneToTopK.ts`, `transforms/findRedundant.ts`

Generators yield operations from [`src/core/ops.ts`](src/core/ops.ts): `cmp(x, y)`, `layer()` and `note(text, region)`. In `cmp` the argument order does not matter (the direction decides where the minimum goes), whereas in URLs `3-1` means a descending comparator. Run one kata's tests with `npx vitest tests/algorithms/sorters.test.ts`.

## Project layout

```
src/core/         data model, evaluation, URL codec, layout (no framework code)
src/algorithms/   generators, transforms and verifiers (the katas)
src/components/   Svelte visualizer island, its view model, colours and screen-reader text
src/pages/        Astro pages
tests/            Vitest suites; tests/support holds the brute-force reference checks
```

## References

- D. E. Knuth, _The Art of Computer Programming, Vol. 3: Sorting and Searching_, Section 5.3.4.
- K. E. Batcher, "Sorting networks and their applications", AFIPS 1968.
- I. Parberry, "The pairwise sorting network", Parallel Processing Letters, 1992.
