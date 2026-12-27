---
name: over-mocking
description: "Detects tests in the current diff that mock so much of the system under test that assertions only verify the mocks themselves (tautological tests). AST-walks *.test.ts(x) files for vi.mock / vi.fn / vi.spyOn / vi.mocked, counts mocked modules per describe block, classifies each expect() as behavioral vs tautological, and flags smells: ≥3 mocked modules with zero behavioral assertions, domain mocking domain (onion violation), mocking a repo together with the DB driver, mocking child React components, mocking the main pipeline function, mocking the auth provider, mocking core domain logic. Pairs with pr-self-review and uncovered-branches — run before opening a pull request, or whenever the user asks about mock sprawl, tautological tests, or whether a test actually proves anything. BLOCKS when a CRITICAL smell is found. Trigger terms: over-mocking, too many mocks, mock sprawl, tautological test, am I mocking too much, test only asserts on mocks, mock the repo not the db, mock the port not the adapter."
metadata:
  tags: workflow, testing, vitest, mocks, test-quality, pre-pr, severity-gate
---

# Over-Mocking

A pre-PR check for a Vitest + React Testing Library test suite that answers one question: **when this test passes, has anything real actually been verified?**

A test that mocks the repository, the model adapter, and the main pipeline function, then asserts `expect(repo.save).toHaveBeenCalled()`, proves only that the test configured its mocks correctly. The code under test is a middleman — the test tests the middleman's paperwork, not its decisions.

This skill flags that pattern. It composes cleanly with:
- `pr-self-review` — the review harness.
- `uncovered-branches` — *is the branch tested?*
- `over-mocking` — *does the test actually prove anything?*

Invoke explicitly. Not a git hook.

## How to configure for your project

Before running, set a few project-specific values. The skill reads them from the repo rather than hard-coding paths:

| Setting | How to resolve |
|---|---|
| **Test file locations** | Default `**/*.test.ts` and `**/*.test.tsx`. Many projects put backend tests under a package-level `test/` folder and frontend tests colocated next to components — honor whatever each package already does. |
| **Package roots** | Any directory with its own `package.json` and a `vitest.config.*`. Each root is scanned independently. |
| **Critical modules** | Project-specific — list the files whose mocking must be treated as CRITICAL (e.g. the auth provider, the main domain pipeline, the security/injection guard). Record them as `<critical-security-module>`, `<critical-auth-module>` placeholders and resolve to real paths per repo. |
| **Port shape convention** | By default, variables ending in `Repo`, `Service`, `Adapter`, `Port`, `Client` are treated as collaborators. Adjust the suffix list to match your codebase. |
| **Integration test suffix** | Projects often split hermetic tests (`*.test.ts`) from DB/integration (`*.it.test.ts`). Match what the repo already uses. |
| **Base branch** | Default `main`. Override via `git symbolic-ref refs/remotes/origin/HEAD` or ask the user. |

## When to use

Load this skill when the diff contains any `*.test.ts` / `*.test.tsx` file in any package. Also load when the user says *"am I mocking too much?"*, *"tautological tests?"*, *"mock sprawl"*, *"should I mock this?"*.

Skip for:
- Diffs with no test file changes.
- End-to-end tests — those use real browsers, mocking is a different conversation.
- Pure fixture / snapshot additions.
- Documentation-only test-file edits (renaming a `describe` label).

## Core principle

**Mocks exist to isolate the system under test from the world, not from itself.** Good mock boundaries live at the adapter seam — network, filesystem, Postgres, the LLM. Bad mock boundaries live *inside* the domain, replacing collaborators that the code under test *is supposed to orchestrate*.

Mocking is not banned. Mocking the wrong thing is.

## Step 1 — Detect scope

```sh
git diff --name-only --diff-filter=ACMR origin/main...HEAD   # committed vs main
git diff --name-only --diff-filter=ACMR HEAD                 # uncommitted vs HEAD
git status --porcelain                                        # untracked fallback
```

Filter to `*.test.ts` / `*.test.tsx`. Exclude anything under `node_modules/`, any vendored-sample directories the repo has, and `*.d.ts`.

Bucket per package. Discover packages by walking up from each changed test file to the nearest `package.json` that declares Vitest.

Empty result → emit `NO TEST FILES IN DIFF` and exit.

## Step 2 — Mock census per test file

Parse each test file with the TypeScript compiler API. For each `describe` block (or the file top level if there is none), collect:

| Signal | AST shape |
|---|---|
| **Hoisted module mock** | `vi.mock('<path>', ...)` call |
| **Local fn mock** | `const x = vi.fn()` / `vi.fn().mockReturnValue(...)` |
| **Spy** | `vi.spyOn(obj, 'method')` |
| **Typed mock access** | `vi.mocked(x)` |
| **Manual stub via arg** | object literals passed into a factory whose shape matches a port type (`{ save: vi.fn(), findById: vi.fn() }`) — detect by: all properties are `vi.fn()` and the variable name ends in `Repo`, `Service`, `Adapter`, `Port`, `Client` |

Record for each `describe`:
- `mockedModules: string[]` — the `vi.mock` targets.
- `mockedCollaborators: string[]` — manual stubs matching the port shape.
- `totalMocks = mockedModules.length + mockedCollaborators.length`.

## Step 3 — Assertion census

For each `it` block, walk `expect(...).<matcher>(...)` and classify:

### Tautological matchers (verify the mock, not the code)
- `toHaveBeenCalled`, `toHaveBeenCalledTimes`, `toHaveBeenCalledWith`, `toHaveBeenLastCalledWith`, `toHaveBeenNthCalledWith` — when the receiver is a `vi.fn()` / `vi.mocked(...)` / spy.
- `expect(mock.mock.calls[...]).toEqual(...)` — same idea, uglier.
- `toReturn*` on a `vi.fn()` whose return value was set by the same test.

### Behavioral matchers (verify real output)
- Any assertion on the return value of the system under test.
- `toEqual` / `toMatchObject` on a value the code constructed (not a mock return).
- DOM assertions via React Testing Library (`toBeInTheDocument`, `toHaveTextContent`, `toHaveAttribute`, `toBeVisible`, `toBeDisabled`).
- Thrown errors asserted with `rejects.toThrow` / `toThrow`.
- Database or filesystem state asserted after the act (integration tests — `*.it.test.ts` or your project's equivalent).

### Boundary case
- `expect(fetchMock).toHaveBeenCalledWith('<expected URL>')` — tautological *unless* the URL is the thing under test (e.g., a URL-builder function). When in doubt, classify as tautological and let the user override.

Per `it`:
- `behavioralCount` = count of behavioral matchers.
- `tautologicalCount` = count of tautological matchers.

## Step 4 — Smell grading

Evaluate each `describe` + its `it` blocks against this table. Pick the highest severity that fires.

### CRITICAL — blocks PR
| Smell | Signal |
|---|---|
| **Tautological test** | For an `it`: `tautologicalCount ≥ 1` and `behavioralCount = 0` |
| **Mocking the main pipeline function** | `vi.mock(...)` target resolves to `<critical-security-module>` or the symbol that defines the project's core guarantee is replaced with `vi.fn()` (defeats the invariant the module exists to enforce) |
| **Mocking core domain logic** | `vi.mock(...)` on the module that assembles the system's primary behavior, or a replacement that strips a required guard/decorator |
| **Model-adapter mocked AND core domain logic mocked** | both stubs present in the same `describe` — nothing real runs |
| **Mocking the system under test** | `vi.mock(...)` of the module that the test file is named after (e.g., `grounding.test.ts` mocks `grounding`) |

### HIGH — reported, not blocking
| Smell | Signal |
|---|---|
| **Mock sprawl** | `totalMocks ≥ 3` in a single `describe` and `behavioralCount` across its `it` blocks totals < 2 |
| **Repo + driver double-mock** | Same `describe` mocks a `*Repo` port **and** `drizzle-orm` / `postgres` / `pg` |
| **Domain mocks domain** | A test inside `<domain>/**` mocks another module inside the same `<domain>/**` — mock at the port seam (the module's `ports.ts` or a shared contract package), not inside the domain |
| **Mocking the auth provider** | Only one real impl exists; swapping it hides auth-shape drift (resolve `<critical-auth-module>` to the real path in your repo) |
| **Child component mocked with internals asserted** | A React test replaces `<Child />` with `vi.fn()` / jest-mock and asserts on the child's props — test through the user-visible DOM instead (see `react-testing-library` skill) |

### MEDIUM
| Smell | Signal |
|---|---|
| **`global.fetch` mocked directly** | `vi.stubGlobal('fetch', ...)` or `global.fetch = vi.fn()` — prefer MSW in frontend packages or an HTTP adapter port in backend packages |
| **Time mocked without `vi.useRealTimers` teardown** | `vi.useFakeTimers()` without an `afterEach` restoring real timers |
| **Mocking a Zod schema** | `vi.mock('.../schema')` — schemas are data, not behavior; import the real one |
| **`any`-typed mock** | `const x: any = vi.fn()` — breaks type-level safety for a short-term win |

### LOW
| Smell | Signal |
|---|---|
| **Single `vi.fn()` with only `toHaveBeenCalled`** | And no behavioral matcher — minor, possibly legitimate (fire-and-forget hooks). Flag for visibility only |

Resolution: when a smell straddles two tiers, pick the higher.

## Step 5 — Suggest the right seam

For each flagged smell, propose the replacement. Don't rewrite the test; propose it inline.

| Smell | Suggested replacement |
|---|---|
| Tautological test | Replace `toHaveBeenCalledWith(x)` with `expect(result).toEqual(...)` on the SUT's return value. If the SUT returns nothing, question whether this function needs a test at all. |
| Repo + driver double-mock | Mock the **repo port** only (the interface exported from the module's `ports.ts`). Let the real repo implementation be exercised via an integration test (e.g. `*.it.test.ts`) backed by Testcontainers Postgres. |
| Domain mocks domain | Move the collaborator to a port (a shared contracts package or the module's `ports.ts`), inject it via the composition root, and swap it in the test with an in-memory fake, not `vi.mock`. |
| `global.fetch` mocked | **Frontend**: MSW handler. **Backend**: inject an `HttpClient` port and pass a fake. |
| Child component mocked | Render the real child; assert on user-visible output. Only mock a child when it has an unavoidable side-effect (portal, animation, canvas). |
| Core domain logic / auth provider mocked | Delete the mock. Use a real fixture input that triggers the branch you're testing — those guards are the point of the system. |

## Step 6 — Verdict & merge gate

- `MOCKING BLOCKED` — any CRITICAL smell. Refuse PR-ready. State the exact `file:line` and which rule fired.
- `READY — WITH MOCK SMELLS` — ≥ 1 HIGH, zero CRITICAL. Proceed on request; surface the HIGH list.
- `READY` — only MEDIUM / LOW / clean.

Override: user must say *"accept the mock smell"*, *"proceed anyway"*, or *"will refactor in follow-up #<link>"*. Record the override verbatim in the final message.

## Step 7 — Report format

One Markdown block, skimmable.

```
# Over-Mocking — <branch> vs main

## Scope
- Test files scanned: 4
  - <pkg-a>/test/reviews-helpers.test.ts
  - <pkg-a>/test/grounding.test.ts
  - <pkg-b>/src/app/.../FindingsPanel/FindingsPanel.test.tsx
  - <pkg-b>/src/app/.../AgentEditor/AgentEditor.test.tsx

## Findings
| Severity | File:Line | Describe → It | Smell | Suggested seam |
| CRITICAL | <pkg-a>/test/reviews-helpers.test.ts:42 | "runReview" → "persists the review" | Tautological: 3 mocks, 0 behavioral asserts | Assert on returned Review entity, not repo.save calls |
| CRITICAL | <pkg-a>/test/grounding.test.ts:18 | "ground" → "drops ungrounded findings" | Core domain logic mocked | Delete vi.mock('../src/grounding'); use a real diff fixture |
| HIGH     | <pkg-a>/test/reviews-helpers.test.ts:42 | same | Repo + Drizzle double-mock | Mock the ReviewRepo port, add a Testcontainers .it.test for the real repo |
| MEDIUM   | <pkg-b>/.../FindingsPanel.test.tsx:31 | "renders" → "shows findings" | Child <FindingCard /> mocked | Render real FindingCard; assert on screen.getByText(finding.message) |

## Mock census
| File | describe | Mocked modules | Mocked collaborators | Behavioral asserts |
| <pkg-a>/test/reviews-helpers.test.ts | runReview | 2 | 1 | 0 |
| ... |

## Verdict
MOCKING BLOCKED — 2 CRITICAL, 1 HIGH, 1 MEDIUM
Blocker: <pkg-a>/test/reviews-helpers.test.ts:42 — tautological test
```

See [`examples.md`](examples.md) for a filled-in sample, the tautological-vs-behavioral boundary cases, and the Testcontainers rewrite pattern.

## Non-goals

- **Not an anti-mock crusade.** Mocking the model adapter, the filesystem, time, random, and `fetch` at the adapter seam is correct. The skill flags *patterns*, not individual `vi.fn()` calls.
- **Not a test writer.** Skeletons and seams are suggestions; nothing is written to disk.
- **Not a coverage tool.** Pair with `uncovered-branches` for that.
- **Not a snapshot-test linter.** Snapshot critiques are out of scope.
- **Does not run tests.** Pure static analysis of the test files + their imports. CI owns actual execution.
- **Does not open the PR.** Hand control back on a clean verdict.
