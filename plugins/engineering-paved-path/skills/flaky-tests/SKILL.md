---
name: flaky-tests
description: "Reads new/modified test files in the current branch's diff and flags the code patterns that make a Vitest suite non-deterministic — real timers, wall-clock dates, un-awaited async, order-dependent shared state, real network/IO, un-seeded randomness, timing-based assertions. Separates hermetic *.test.ts (must be isolated) from DB-backed *.it.test.ts (testcontainers is allowed) and applies the right rule to each. BLOCKS when a CRITICAL flakiness source ships (real sleep, dangling timer, uncaught rejection, DB state leak between hermetic runs). Invoke before opening a pull request or whenever the user asks 'is this test flaky?', 'why did CI pass locally and fail on the runner?', 'are my timers fake?'. Trigger terms: flaky tests, intermittent failure, non-deterministic test, real timer, setTimeout in test, Date.now in test, race condition, test ordering, shared state leak, before pull request."
metadata:
  tags: workflow, testing, flakiness, vitest, pre-pr, severity-gate
---

# Flaky Tests

A pre-PR check that answers one question: **do the tests my diff adds or changes depend on anything the next run can't reproduce?**

A flaky test is one that can pass today and fail tomorrow on the same commit — the usual suspects are real timers, wall-clock reads, un-awaited promises, shared module-level state, real network I/O, un-seeded randomness, and `toBeLessThan(ms)`-style timing assertions. This skill walks the AST of changed test files, scores each signal, and refuses to green-light a PR that ships a known source of intermittent failure.

## How to configure for your project

| Placeholder | Meaning | Example mapping |
|---|---|---|
| `<project-src>` | Where production source + tests live | `src/**`, `packages/*/src/**` |
| `<hermetic-tests>` | Tests that must be isolated (no real DB / net) | `*.test.ts`, `*.test.tsx` |
| `<integration-tests>` | Tests allowed to spin up testcontainers / real DB | `*.it.test.ts` |
| `<long-lived-fixture>` | Function that boots a long-lived app / server used by tests | `buildApp()`, `createServer()` |

## When to use

Invoke explicitly. Use it:
- After writing or changing tests, before opening a pull request.
- When the user says *"is this test flaky?"*, *"why does CI fail intermittently?"*, *"my test passes locally but not on CI."*
- When a reviewer asks about determinism on a specific suite.

Load when the diff contains `<hermetic-tests>` or `<integration-tests>` under `<project-src>`.

Skip for:
- Doc-only, config, lockfile, migration-only, or generated-code diffs.
- Snapshot updates (`__snapshots__/`, `*.snap`).
- E2E specs — browser flows have their own retry / isolation story.
- Pure refactors inside a test file with no new assertion or no new async / timer / IO call.

## Core principle

**A test that can fail without a code change is a bug — not a nuisance.** The skill doesn't score "quality" or style; it enumerates concrete sources of non-determinism. It separates hermetic tests (must have none) from integration tests (testcontainers is explicitly allowed) and applies the right rule to each. CRITICAL flakiness blocks the merge.

## Step 1 — Detect scope

```sh
git diff --name-only --diff-filter=ACMR origin/main...HEAD
git diff --name-only --diff-filter=ACMR HEAD
git status --porcelain
```

Classify every test file:

| Bucket | Match | Allowed shape |
|---|---|---|
| **Hermetic unit** | `*.test.ts(x)` not ending in `.it.test.ts` | No real time, no real net, no real DB. Mocks + fake timers + in-memory. |
| **Integration (DB-backed)** | `*.it.test.ts` | Real Postgres via testcontainers is allowed; real external HTTP out is NOT. |
| **E2E** (out of scope) | configurable | Skip. |

Empty list → emit `NO TEST DIFFS TO ANALYZE` and exit.

## Step 2 — The flakiness-signal taxonomy

| # | Signal | What to find | Why it flakes |
|---|---|---|---|
| 1 | **Real `setTimeout` / `setInterval` / `setImmediate`** | Any timer-queuing call not preceded by `vi.useFakeTimers()` | Scheduler jitter + CI load slow the callback past the assertion |
| 2 | **`new Date()` / `Date.now()`** inside the assertion or setup | Wall-clock reads without `vi.setSystemTime(...)` | Day boundary, DST, leap second rolls over mid-run |
| 3 | **Un-awaited async** | A call that returns a Promise and is neither `await`-ed nor returned | The assertion races the resolution |
| 4 | **Dangling microtask / timer leaks** | `vi.useFakeTimers()` without a matching `vi.useRealTimers()` in `afterEach`, or `setTimeout(..., 0)` with no `vi.runAllTimers()` | Later tests inherit fake timers and silently hang |
| 5 | **Shared module-level state** | Mutable top-level `let` / `const arr = []` reset only by import order | Test N relies on test N-1's side effect |
| 6 | **Order dependence** | Uses `it.only`, numeric-prefixed `it("1 ... ")`, or asserts on insertion order of a non-ordered structure | Reordering the file changes the result |
| 7 | **Real network / IO** in a hermetic test | `fetch(` / `http.request` / git clients / `fs.promises.write*` with a real path | External service goes down → red suite |
| 8 | **Un-seeded randomness** | `Math.random()`, `crypto.randomUUID()`, `faker.*` without a seed, when the value is in the assertion | Occasional collision |
| 9 | **Timing-based assertion** | `expect(duration).toBeLessThan(ms)`, `expect(start - end).toBeLessThanOrEqual(ms)` | CI load changes elapsed time |
| 10 | **`<long-lived-fixture>` imported without matching teardown** | `buildApp()` / `createServer()` called with no `app.close()` in `afterAll` | Background handles / timers leak across files |
| 11 | **`vi.spyOn` not restored** | `vi.spyOn(...)` with no `vi.restoreAllMocks()` in `afterEach` | Spy leaks into next file |
| 12 | **Expect inside a callback with no `done` / `return`** | `arr.forEach(x => expect(x).toBe(y))` where `x` is produced async | Early green when assertion never runs |
| 13 | **Event-stream wait with real sleep** | `await new Promise(r => setTimeout(r, N))` where `N > 0` as a substitute for waitFor | Scheduler-sensitive; CI fails |
| 14 | **Integration test that mutates a shared row** | `*.it.test.ts` updates a seed row without a per-test tx or cleanup | Parallel test files collide in the same DB |

Add a signal only when the pattern matches literally in the diff's test file, not in the production code it imports.

## Step 3 — Severity grading

| Severity | Trigger |
|---|---|
| **CRITICAL** | Signal 1 (real timer with no fake), 4 (timer leak into next test), 7 (real network in hermetic suite), 10 (unclosed long-lived fixture), 13 (real sleep), 14 (shared-row mutation without cleanup). Ship them and the suite will fail intermittently in CI. |
| **WARNING** | Signals 2, 3, 5, 6, 8, 9, 11, 12. Correctness risk, not always observable locally, will bite on a different machine / in CI. |
| **INFO** | Signal 2 when the date is only used to format output (never asserted on); Signal 8 when the random value is logged but not asserted. Worth noting, not blocking. |

Pick the higher when two apply. Integration-bucket files get Signal 7 downgraded to WARNING for *testcontainer* hits (that's the point), but CRITICAL stays for real external URLs.

## Step 4 — Suggest fixes per signal

Propose the smallest repair inline — don't write it to disk.

- **Signal 1 (real `setTimeout`)** →
  ```ts
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());
  vi.advanceTimersByTime(1_000);
  ```
- **Signal 2 (wall-clock)** → `vi.setSystemTime(new Date("2026-01-15T00:00:00Z"));`
- **Signal 3 (un-awaited)** → `await fn()` or `return fn()` in the arrow body.
- **Signal 7 (real network)** → `vi.mock(...)` or inject a fake via a container override.
- **Signal 10 (unclosed long-lived fixture)** →
  ```ts
  let app: FastifyInstance;
  beforeAll(async () => { app = await buildApp({ overrides: { ... } }); });
  afterAll(async () => { await app.close(); });
  ```
- **Signal 13 (real sleep as wait)** → replace with `vi.waitFor(() => expect(events).toContainEqual(...))`.
- **Signal 14 (shared-row mutation)** → wrap mutating test in a per-case DB transaction that rolls back in `afterEach`, OR pick a fixture row the suite owns exclusively.

Keep each repair snippet ≤ 10 lines. If the same signal fires in ≥ 3 places inside the same `describe`, coalesce into one finding.

## Step 5 — Verdict & merge gate

- `MERGE BLOCKED` — any CRITICAL. State the exact `test-file:line` and which signal triggered. Override recorded verbatim.
- `READY — WITH GAPS` — ≥ 1 WARNING, 0 CRITICAL. Surface the WARNING list + repair snippets.
- `READY` — only INFO or clean.

## Step 6 — Report format

```
# Flaky Tests — <branch> vs main

## Scope
- Hermetic test files: 2
  - src/modules/items/service.test.ts
  - src/app/items/ItemsView.test.tsx
- Integration test files: 1
  - src/modules/items/routes.it.test.ts

## Signals
| Severity | File:Line | Signal | Fix |
| CRITICAL | src/modules/items/service.test.ts:34 | #1 real setTimeout | vi.useFakeTimers + advanceTimersByTime |
| CRITICAL | src/modules/items/service.test.ts:71 | #10 buildApp() with no close | wrap in beforeAll/afterAll |
| WARNING  | src/app/items/ItemsView.test.tsx:12 | #3 un-awaited mutateAsync | await user.click |
| WARNING  | src/modules/items/routes.it.test.ts:18 | #14 mutates shared row | wrap test in a tx that rolls back |
| INFO     | src/modules/items/service.test.ts:54 | #2 new Date() only in log | pin with vi.setSystemTime or ignore |

## Verdict
MERGE BLOCKED — 2 CRITICAL, 2 WARNING, 1 INFO
```

## Non-goals

- **Not a retry runner.** The skill does NOT run the tests 10× to "detect" flakiness.
- **Not a style tool.**
- **Not a coverage tool.** Use `uncovered-branches` for branch counters and `edge-cases` for semantic input coverage.
- **Not a mock quality tool.** Use `over-mocking` for mock sprawl / tautological assertions.
- **Does not open the PR.**

## Pairs with

- [`uncovered-branches`](../uncovered-branches/SKILL.md) — syntactic coverage.
- [`edge-cases`](../edge-cases/SKILL.md) — semantic coverage.
- [`over-mocking`](../over-mocking/SKILL.md) — a tautological test is often ALSO a flaky test.
- [`react-testing-library`](../react-testing-library/SKILL.md) — on the client, Signals 3 / 12 are RTL misuse.
