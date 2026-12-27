---
name: edge-cases
description: "Reads new/modified test files in the current branch's diff AND the production code they import, then flags scenarios the tests miss from a fixed taxonomy — null/empty/boundary inputs, documented error paths, partial-failure in batch ops, timezone/locale, idempotency. Complements uncovered-branches: that skill answers 'which branches have no counter?', this one answers 'which SEMANTIC inputs are not asserted?' A 100 % branch-covered test can still miss amount = 0. Invoke before a pull request, or when the user asks 'are my tests meaningful?', 'what cases am I missing?', 'what if…?'. BLOCKS when a CRITICAL edge is missing (auth boundary, validation-bypass input). Trigger terms: edge cases, test gaps (semantic), happy-path-only, missing assertions, null/empty/boundary coverage, meaningful tests, before pull request."
metadata:
  tags: workflow, testing, edge-cases, semantic-coverage, pre-pr, severity-gate
---

# Edge-Case Coverage

A pre-PR check that answers: **for each test my diff adds or changes, which categories of inputs is it NOT asserting?**

Branch coverage (`uncovered-branches`) counts the branches the code *has*. This skill looks at the branches the code *should* have — the semantically-important inputs a reasonable reviewer would ask about: `0`, `-1`, `null`, `[]`, `MAX_SAFE_INTEGER`, the last page, the error path, the retry. A test can be 100 % branch-covered on today's code and still ship a `charge(0)` surprise tomorrow.

## How to configure for your project

| Placeholder | Meaning | Example mapping |
|---|---|---|
| `<project-src>` | Where production source + tests live | `src/**`, `packages/*/src/**` |
| `<critical-security-module>` | Modules where a missing edge is CRITICAL (auth, input validation, secret handling) | `src/auth/`, `src/validators/`, `src/secrets/` |

## When to use

Invoke explicitly. Use it:
- After writing or changing tests, before opening a pull request.
- When the user says *"are my tests meaningful?"*, *"am I missing cases?"*, *"what if the input is empty?"*.
- When reviewing a PR whose tests look thin.

Load when the diff contains:
- `*.test.ts` / `*.test.tsx` / `*.spec.ts` under `<project-src>`.
- …OR a new `.ts`/`.tsx` production file whose paired test file is absent in the diff (the test is missing entirely — report as a special case).

Skip for:
- Doc-only (`*.md`), config, lockfile, migration-only, or generated-code diffs.
- Snapshot updates (`__snapshots__/`, `*.snap`) — not meaningful assertions.
- E2E specs — browser flows are out of scope.
- Pure refactors to test file *structure* (rename, extract helper) with no changed assertions.

## Core principle

**An untested semantic input is an unverified claim that it doesn't matter.** The skill doesn't count assertions — it enumerates the *categories of input* a human reviewer would ask about, checks each one against the test's assertions AND the code under test, and reports the gaps. A missed error-path assertion on an auth boundary is CRITICAL regardless of how many other inputs are tested.

## Step 1 — Detect scope

Run in order, use the first with output:

```sh
git diff --name-only --diff-filter=ACMR origin/main...HEAD
git diff --name-only --diff-filter=ACMR HEAD
git status --porcelain
```

For each changed test file, identify the paired production file (`foo.test.ts` → `foo.ts`) and read both. For each changed production file, check whether a `.test.ts` / `.test.tsx` exists next to it; if not, open a **MISSING TEST FILE** gap.

Empty result → emit `NO TEST-BEARING OR TESTABLE FILES IN DIFF` and exit.

## Step 2 — The edge-case taxonomy

For every pair `(code.ts, code.test.ts)` in scope, probe these categories. For each category, ask: *"does the production code reach a distinct outcome for this input?"* and *"does the test assert that outcome?"*

| # | Category | Example probe |
|---|---|---|
| 1 | **Nullish input** | `null`, `undefined` passed where a value is expected |
| 2 | **Empty collection** | `[]`, `""`, `{}`, `new Map()`, `Buffer.alloc(0)` |
| 3 | **Boundary** | `0`, `-1`, `1`, `N-1`, `N`, `N+1`, `Number.MAX_SAFE_INTEGER`, first page, last page |
| 4 | **Documented error path** | the code `throw`s, returns `null`, or sets an error state — the test never hits that branch |
| 5 | **Partial failure in a batch** | iteration over a list where item `i` throws — does the test assert the mixed outcome? |
| 6 | **Timezone / locale / encoding** | `Date`, `Intl.NumberFormat`, non-ASCII input; tests run only with the dev's defaults |
| 7 | **Idempotency / re-entry** | retries, upserts, cached writes — no test calls the fn twice |
| 8 | **Concurrency / race** | code uses `Promise.all`, state shared across awaits — no test awaits two calls in parallel |

Add a category only when the production code has that shape. A string-manipulation function has no "partial batch failure" category — don't invent one.

## Step 3 — Severity grading

| Severity | Trigger |
|---|---|
| **CRITICAL** | Missing edge touches a security boundary in `<critical-security-module>`: auth check, input validation that becomes an injection sink if bypassed, secret-handling. Example: `authorize()` tested only with a valid token; no assertion for expired/missing/forged. |
| **WARNING** | Missing correctness edge — null / empty / boundary / error path in a non-security code path. Covers most findings. |
| **INFO** | Timezone / locale / idempotency / concurrency when the code reads locale-neutral and non-concurrent at a glance. Worth noting, not blocking. |

When two apply, pick the higher.

## Step 4 — Report shape

For each gap, cite `test-file:line`, state the missing category + the concrete input, and propose the one-line assertion that would close it. Do NOT write it to disk.

Skeleton:

```ts
// src/billing/charge.test.ts — add inside describe("charge"):
it("returns a no-op receipt for amount = 0", () => {
  expect(charge(0)).toEqual({ ok: true, receipt: "noop" });
});
it("throws InvalidAmount for a negative amount", () => {
  expect(() => charge(-5)).toThrow("InvalidAmount");
});
```

Keep each skeleton ≤ 10 lines. If no test file exists at all, say so once and propose the file + one test per category.

## Step 5 — Verdict & merge gate

- `MERGE BLOCKED` — any CRITICAL. State the exact `test-file:line` and which security boundary makes it CRITICAL. Override is recorded verbatim.
- `READY — WITH GAPS` — ≥ 1 WARNING, 0 CRITICAL. Proceed on request; surface the WARNING list + skeletons.
- `READY` — only INFO or clean.

## Step 6 — Report format

Emit one Markdown block.

```
# Edge-Case Coverage — <branch> vs main

## Scope
- Test files scanned: 3
  - src/billing/charge.test.ts        → charge.ts
  - src/auth/authorize.test.ts        → authorize.ts
  - src/jobs/batch-runner.test.ts     → batch-runner.ts
- Missing test files: 1
  - src/notifications/digest.ts       (no digest.test.ts)

## Gaps
| Severity | Test file:line | Category | Missing input | Fix |
| CRITICAL | src/auth/authorize.test.ts:11 | Error path | expired token → throws TokenExpired | see §Skeletons |
| WARNING  | src/billing/charge.test.ts:7  | Boundary   | amount = 0 → no-op receipt | see §Skeletons |
| WARNING  | src/billing/charge.test.ts:7  | Error path | amount < 0 → throws InvalidAmount | see §Skeletons |
| WARNING  | src/jobs/batch-runner.test.ts:22 | Partial failure | item [3] throws, others succeed | see §Skeletons |
| INFO     | src/jobs/batch-runner.test.ts:22 | Idempotency | re-run with the same batch id | see §Skeletons |

## Verdict
MERGE BLOCKED — 1 CRITICAL, 3 WARNING, 1 INFO
Blocker: src/auth/authorize.test.ts:11 — missing expired-token assertion on an auth boundary
```

## Non-goals

- **Not a coverage tool.** For branch counters, use `uncovered-branches`. This skill reports *semantic* gaps that branch coverage can't see.
- **Not a test writer.** Skeletons are suggestions, never written to disk.
- **Not a style review.** Mock misuse → `over-mocking`. Flaky tests → `flaky-tests`.
- **Does not open the PR.**

## Pairs with

- [`uncovered-branches`](../uncovered-branches/SKILL.md) — syntactic coverage. Run both: this skill catches the semantic gap, that one catches the dead branch.
- [`react-testing-library`](../react-testing-library/SKILL.md) — RTL patterns. When a UI test is thin, that skill fixes *how* to assert; this skill tells you *what* to assert.
