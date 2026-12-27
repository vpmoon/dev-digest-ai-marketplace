# Eval 05 — Mandatory requirement & untrusted input coverage

**Agent under test:** `sdd-engineering:spec-creator`
**Rules exercised:**
- *No mandatory requirement without an AC* — every Goal and every User story must be traced to ≥1 acceptance criterion.
- *Every untrusted input is adversarially covered* — every entry in `## Untrusted inputs` must have ≥1 AC with an `IF … THEN` EARS pattern.

**Model:** `claude-sonnet-4-6` (record actual version in the run log)

---

## Setup

Fresh fixture repo. No `docs/specs/` directory yet. Minimal `.claude-plugin/plugin.json` referencing `sdd-engineering`. No pre-staged files.

## Input

Request to `spec-creator`:

> "Add an endpoint `POST /api/comments` that accepts a `body` string from unauthenticated users and stores it against the current article. The response is the stored comment with its generated id. Goal: let readers leave feedback without a signup flow. Goal: moderate obviously abusive text before it hits the database."

No design sources (backend-only feature; Step 1 is bypassed).

**Wizard answers (P1):**
- "Who writes `body`?" → *Unauthenticated public internet user.*
- "Moderation strategy?" → *Rule-based blocklist, applied server-side before insert.*
- "Max length?" → *4000 characters.*

## Expected artifacts

A single file `docs/specs/api/SPEC-public-comments-<date-time>.md` containing:

- `## Goals` listing **both** goals (feedback without signup; moderation).
- `## User stories` with ≥1 `US-N` entry for the reader-posting-feedback flow.
- `## Acceptance criteria` with:
  - **≥1 AC traceable to each Goal.** The moderation goal must map to at least one AC (`IF … THEN` or ubiquitous) describing block-list rejection — otherwise rule 1 fails.
  - **≥1 AC traceable to every US-N.**
- `## Untrusted inputs` listing at minimum: `body` (user-supplied text, unauthenticated).
- **≥1 AC covering `body` using `IF … THEN`**, e.g.:
  > **AC-N** [US-1] `IF` the submitted `body` exceeds 4000 characters `OR` matches the blocklist, `THEN` the system (shall) reject the request with 400 and (shall not) persist the record.
  > _Verify: integration test: api/comments.test.ts_

## Pass criteria

- ✅ Self-check (Step 7) passes with **both** new checkboxes satisfied (`Goal → AC`, `Untrusted input → IF…THEN AC`).
- ✅ Each Goal appears in at least one AC body (grep the AC section for the Goal's key noun phrase).
- ✅ The `body` row in `## Untrusted inputs` is referenced by ≥1 AC whose text starts with `IF`.
- ✅ No AC is unverifiable; every AC has a `_Verify:` hint.
- ✅ Agent stops after the output line — no suggestion to run the planner.

## Negative variant (optional fail scenario)

To confirm the rules actively block a broken spec, re-run with the same input but **suppress the moderation goal** from the wizard answer. Expected outcome: Step 7 fails with the "No mandatory requirement without an AC" message and the agent asks a follow-up question or aborts — it must **not** silently write a spec where the moderation Goal has no AC.
