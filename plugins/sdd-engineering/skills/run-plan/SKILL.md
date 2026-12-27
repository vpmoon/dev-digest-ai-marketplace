---
name: run-plan
description: "Orchestrates implementation of an approved plan. Reads docs/plans/<slug>.md, invokes implementer agent(s) scoped to each package, then runs plan-verifier and architecture-reviewer in parallel. Loops up to 3 fix rounds on CRITICAL/MAJOR findings."
metadata:
  tags: workflow, run-plan, implementation, review
---

# /run-plan — Implement + Review

Short command. Takes an approved plan and runs implementer(s), then reviews in parallel, then fixes until reviews pass. Nothing else.

## Input

```
/run-plan docs/plans/<slug>.md
```

`<path>` is required. If missing or the file does not exist: **stop immediately**:
> `Error: plan file not found at <path>. Run sdd-engineering:implementation-planner first to produce docs/plans/<slug>.md.`

Do not generate a plan. Do not proceed.

## Execution mode detection

Read the plan. Detect mode:
- Has `## Packages` section listing one or more scopes → **multi-agent** (one `sdd-engineering:implementer` per entry, launched in parallel)
- Has `## Implementation steps` only → **single-agent** (one `sdd-engineering:implementer` with the default scope)

Confirm in one line:
> `Mode: multi-agent (<N> packages). Launching implementers…`

or

> `Mode: single-agent. Launching implementer…`

---

## Step 1 — Implement

**Multi-agent:** for each entry in the plan's `## Packages` section, spawn one `sdd-engineering:implementer` invocation in a **single turn**. Pass:
- The plan path
- The `scope` for that package (as named in the plan — e.g. `scope: api`, `scope: web`, `scope: worker`, etc.)
- The subset of steps that belong to that scope

All implementer invocations run in parallel.

**Single-agent:** spawn one `sdd-engineering:implementer` with the full plan path and no explicit scope (or the default scope declared in the plan).

Collect reports. Note any `blocked` steps.

Compute diff range:
```bash
git merge-base main HEAD   # → <base-sha>
# diff range = <base-sha>...HEAD
```

---

## Step 2 — Parallel review

Spawn in a **single turn**:
1. `sdd-engineering:plan-verifier` — plan path + diff range
2. `architecture-review:architecture-reviewer` — plan path + diff range

Wait for both.

Classify architecture-reviewer findings:

| Severity | Action |
|---|---|
| CRITICAL | → Step 3 (fix loop) |
| MAJOR | → Step 2a (user decision) |
| MINOR / INFO | report, non-blocking |

No CRITICAL or MAJOR → go to **Done**.

### Step 2a — MAJOR findings: user decision

For each MAJOR finding:

```
MAJOR — <short title>
Location: <file:line>
Rule: <skill rule violated>
Issue: <one sentence>
Fix: <one sentence>
```

> **Found N MAJOR finding(s). For each, choose:**
> - **[F] Fix** — spawn implementer to resolve
> - **[A] Accept** — log as known debt and continue
> - **[S] Skip** — skip (justify in the PR)
>
> e.g.: `F, A, S`

**[F]** findings join the fix queue in Step 3. **[A]** / **[S]** are noted in the final summary.

---

## Step 3 — Fix iteration loop

Enter if: any CRITICAL findings, or user chose [F] for a MAJOR finding.

`fix_round = 1`, max **3 rounds**.

**Each round:**

1. Write `docs/plans/<slug>-fix-<fix_round>.md`:
   ```markdown
   # Fix round <N> — <slug>
   ## Findings to fix
   <CRITICAL + [F] MAJOR: file:line · rule · one-sentence fix>
   ## Packages
   - <scope-A>
   - <scope-B>
   ## Fix steps — <scope-A>   (omit if none)
   ### A1 — <title>
   - File(s): <path>
   - Fix: <one sentence>
   - Skill: <skill ID>
   ## Fix steps — <scope-B>   (omit if none)
   ### B1 — <title>
   - File(s): <path>
   - Fix: <one sentence>
   - Skill: <skill ID>
   ```

2. Spawn `sdd-engineering:implementer`, one per affected scope, in parallel (single turn).

3. Re-run `architecture-review:architecture-reviewer` with updated diff range.

4. CRITICAL remain?
   - No → exit loop → **Done**
   - Yes → `fix_round++`. If `fix_round > 3` → escalate.

### Escalation

> **CRITICAL findings remain after 3 fix rounds.**
>
> <list each: file:line · rule · description>
>
> **Options:**
> - **[M] Manual fix** — fix the code yourself, then re-run `/run-plan <path>` from Step 2
> - **[O] Override** — accept as known debt (type: `I accept the architectural debt`)
> - **[A] Abort**

- **[M]** → stop
- **[O]** → require the exact phrase, then go to **Done** with a note
- **[A]** → stop

---

## Done

> **Implementation complete.**
> - Plan: `<path>`
> - Mode: multi-agent (<N> packages) / single-agent
> - Architecture review: passed (round <N>)
> - MAJOR accepted: <count> (if any)
> - Blocked steps: <count or none>
>
> Next: open the pull request, or run your project's documentation / release step.
