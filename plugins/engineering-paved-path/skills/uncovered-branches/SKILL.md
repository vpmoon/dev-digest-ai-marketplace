---
name: uncovered-branches
description: "Finds decision points (if/else, switch, ??, &&, ||, early return, catch) introduced or changed by the current branch's diff that no test exercises. Runs Vitest with v8 coverage against only the touched files in the affected package, maps v8 branch counters back to AST nodes, and emits a severity-tagged gap report with per-gap test skeletons. Pairs with pr-self-review — run before opening a pull request or whenever the user asks about test gaps, missing coverage, or which branches aren't tested. BLOCKS when a CRITICAL path (catch block, error branch, security/auth guard) is uncovered. Trigger terms: uncovered branches, branch coverage, missing coverage, test gaps, which branches aren't tested, coverage of my diff, pre-pr coverage, before pull request coverage."
metadata:
  tags: workflow, testing, coverage, vitest, v8, pre-pr, severity-gate
---

# Uncovered Branches

A pre-PR check for a Vitest + React Testing Library test suite that answers one question: **of the decision points my diff introduced or changed, which ones have zero test coverage?**

Line coverage is not the goal. A line can be hit while one of its branches (the `else`, the `?? fallback`, the `catch`) stays unexecuted. This skill walks the AST of the changed files, enumerates branch nodes, then overlays v8's branch counters to keep only the gaps.

Invoke explicitly — this is not a git hook. Use it:
- After implementing a feature, before `pr-self-review`.
- When the user says *"did I test everything?"*, *"what's uncovered?"*, *"test gaps?"*.
- When a reviewer asks for a coverage pass on a specific file.

## How to configure for your project

Before running, set a few project-specific values. The skill reads them from the repo rather than hard-coding paths:

| Setting | How to resolve |
|---|---|
| **Package roots** | Any directory with its own `package.json` and a `vitest.config.*`. Each root is scanned independently. |
| **Test file glob** | Default `**/*.test.ts` / `**/*.test.tsx`. Override via each package's `vitest.config` `include`. |
| **Package manager** | Read `packageManager` in `package.json`, or the lockfile (`pnpm-lock.yaml`, `package-lock.json`, `yarn.lock`, `bun.lockb`). Fall back to `npm test` if unclear. |
| **Critical modules** | Project-specific — list the files whose uncovered branches must be treated as CRITICAL (e.g. the auth module, the security module, the main domain pipeline). Record them as `<critical-security-module>`, `<critical-auth-module>` placeholders and resolve to real paths per repo. |
| **Base branch** | Default `main`. Override via `git symbolic-ref refs/remotes/origin/HEAD` or ask the user. |

If a package uses a different package manager than its siblings, use that package's manager when invoking Vitest there.

## When to use

Load this skill when:
- The diff contains `*.ts` / `*.tsx` files under any test-covered package.
- A new branch introduces conditional logic (if / switch / ternary / `??` / `&&` / `||` / guard return / `try/catch`).
- The user explicitly asks about coverage or test gaps.

Skip for:
- Doc-only (`*.md`), config, lockfile, migration-only, or generated-code diffs.
- Pure refactors that touch no decision point (e.g., rename, dead-code removal).
- End-to-end test diffs — browser-driven coverage is out of scope here.
- `*.test.ts` / `*.test.tsx` diffs themselves (tests testing tests is not the goal).

## Core principle

**An untested branch is an unverified claim.** The skill does not estimate a %. It enumerates gaps, grades them by what the branch *does*, and gates on CRITICAL ones. A branch that handles an error or enforces a project invariant (security guard, auth check, injection defense) is treated as CRITICAL even if it looks trivial.

## Step 1 — Detect scope

Run in order, use the first with output:

```sh
git diff --name-only --diff-filter=ACMR origin/main...HEAD   # committed vs main
git diff --name-only --diff-filter=ACMR HEAD                 # uncommitted vs HEAD
git status --porcelain                                        # untracked fallback
```

Filter to `.ts` / `.tsx`, exclude `*.test.*`, `*.d.ts`, `*/migrations/*`, `*/vendor/*`.

Group by package (each runs its own Vitest). Discover packages by walking up from each changed file to the nearest `package.json` that has a Vitest config. Files under the same package root form one group.

Empty result → emit `NO BRANCH-BEARING FILES IN DIFF` and exit.

## Step 2 — Enumerate branches in changed files

For each changed file, parse with the TypeScript compiler API (available via the `typescript` dependency in most packages). Collect nodes whose kind is one of:

| AST node | Branch counted |
|---|---|
| `IfStatement` | `consequent` + `alternate` (even when `alternate` is absent — implicit "false path") |
| `ConditionalExpression` | `whenTrue` + `whenFalse` |
| `SwitchCase` / `DefaultClause` | each case |
| `BinaryExpression` kind `&&` / `\|\|` | short-circuit right-hand-side |
| `BinaryExpression` kind `??` | nullish fallback |
| `CatchClause` | the catch path |
| Early `ReturnStatement` / `ThrowStatement` inside an `if` | the guard exit |
| Optional chaining `?.` | the "undefined" branch |

Intersect the node ranges with the diff hunks' line ranges. Keep only nodes **inside added or modified lines** — the skill reports on *this diff*, not the whole file.

## Step 3 — Run Vitest with v8 branch coverage

For each package that has at least one branch node in Step 2, run Vitest from that package's root with the package's declared manager:

```sh
# invoke via the package's own package manager (pnpm / npm / yarn / bun)
<pm> vitest run \
  --coverage \
  --coverage.provider=v8 \
  --coverage.reporter=json \
  --coverage.include='<changed-file-1>' \
  --coverage.include='<changed-file-2>' \
  --coverage.reportsDirectory=.coverage-ub
```

Read `.coverage-ub/coverage-final.json`. For each file, the v8 report exposes:
- `branchMap` — `{ id: { loc: { start, end }, type } }`
- `b` — `{ id: [hitCountForBranch0, hitCountForBranch1, ...] }`

A branch is **uncovered** when its counter is `0`. Map each AST node from Step 2 to the nearest `branchMap` entry by `loc.start.line` + column; if no overlap is found, mark the node `NO-DATA` (likely the file has no test file at all — still a gap).

### Caveats (hard-earned)
- If packages in the monorepo use different package managers, invoke each with its declared one. Mixing them produces "command not found" or wrong-lockfile warnings.
- v8 branch counters are **statement-level**, so a `&&` inside a `return` may collapse into one id. When this happens, mark the report entry `LOW-RESOLUTION` and note the file so the user can refine the test manually.
- Vitest's `--coverage.include` takes globs relative to the package root, not the repo root. Strip the package-root prefix before passing.
- Don't run the full suite — only the touched files. Typical diff → under 5 s per package.

## Step 4 — Severity grading

| Severity | Trigger |
|---|---|
| **CRITICAL** | `CatchClause` uncovered · branch inside a function named `*Guard`, `*Verify*`, or any function that enforces a documented security / auth / injection invariant · uncovered branch whose consequent `throw`s · uncovered branch inside `<critical-security-module>` or `<critical-auth-module>` (project-specific) |
| **HIGH** | Uncovered branch inside a route / request handler, a DB transaction, or an exported service method |
| **MEDIUM** | Uncovered branch in a React component's conditional render, a `??` fallback for a non-critical default, a `switch` default clause |
| **LOW** | Uncovered branch in a type-narrowing guard whose both sides return the same value, or a defensive nullish check on a value the compiler proves non-null |

Resolution: when in doubt between two tiers, pick the higher.

## Step 5 — Suggest a test skeleton per gap

For each gap, draft a minimal test the user can accept or reject. Do not write the test to disk — propose it inline. Match the package's style:

- **Backend / Node packages** → `describe/it` + the module's existing test helpers (grep for one of its `*.test.ts` files to match the pattern).
- **Frontend / React packages** → React Testing Library + `userEvent`; use `screen.getBy*` with role queries.
- **Pure logic packages** → plain Vitest, no DOM.

Example skeleton for a catch gap in a hypothetical `run-executor.ts:84`:

```ts
it('falls back to empty findings when the model throws', async () => {
  const exec = buildExecutor({ model: { run: () => { throw new Error('boom') } } })
  const out = await exec.run(input)
  expect(out.findings).toEqual([])
  expect(out.score).toBe(0)
})
```

Keep each skeleton ≤ 10 lines. If the gap is in a file that has **no test file at all**, include a one-line note: *"create `<file>.test.ts` first — no existing suite found."*

## Step 6 — Verdict & merge gate

- `COVERAGE BLOCKED` — any CRITICAL gap. Refuse to approve a PR-ready state. State the exact `file:line` and which rule makes it CRITICAL.
- `READY — WITH GAPS` — ≥ 1 HIGH, zero CRITICAL. Proceed on request; surface the HIGH list and the suggested skeletons.
- `READY` — only MEDIUM / LOW / clean.

Override: user must say *"accept the gap"*, *"proceed anyway"*, or *"will cover in follow-up #<link>"*. Record the override verbatim in the final chat message.

## Step 7 — Report format

Emit one Markdown block. Keep it skimmable.

```
# Uncovered Branches — <branch> vs main

## Scope
- Packages scanned: <pkg-a>, <pkg-b>
- Files with branch-bearing changes: 3
  - <pkg-a>/src/modules/reviews/run-executor.ts   (4 branches, 1 uncovered)
  - <pkg-a>/src/modules/reviews/service.ts         (6 branches, 2 uncovered)
  - <pkg-b>/src/grounding.ts                       (3 branches, 0 uncovered)

## Gaps
| Severity | File:Line | Branch | Why it matters | Skeleton |
| CRITICAL | <pkg-a>/src/modules/reviews/run-executor.ts:84 | catch | model-failure fallback | see §Skeletons |
| HIGH     | <pkg-a>/src/modules/reviews/service.ts:122     | ?? fallback on scorer | default score path | see §Skeletons |
| MEDIUM   | <pkg-a>/src/modules/reviews/service.ts:47      | switch default        | unknown status      | see §Skeletons |

## Skeletons
### CRITICAL · run-executor.ts:84
```ts
it('falls back to empty findings when the model throws', async () => { ... })
```
### HIGH · service.ts:122
```ts
it('defaults score to 0 when scorer returns nullish', () => { ... })
```

## Verdict
COVERAGE BLOCKED — 1 CRITICAL, 1 HIGH, 1 MEDIUM
Blocker: <pkg-a>/src/modules/reviews/run-executor.ts:84 — uncovered catch
```

See [`examples.md`](examples.md) for a filled-in sample run and the LOW-RESOLUTION / NO-DATA edge cases.

## Non-goals

- **Not a coverage dashboard.** No %, no history, no HTML report. One run, one gap list.
- **Not a test writer.** Skeletons are suggestions, never written to disk by this skill.
- **Not a full test run.** Only touched files. CI owns the full-suite coverage number.
- **Not a style/quality review.** Pair with `pr-self-review` for architecture, security, and TS checks.
- **Not a replacement for e2e.** Browser flows stay in the e2e package — this skill does not try to reason about them.
- **Does not open the PR.** On a clean verdict, hand control back to the user.
