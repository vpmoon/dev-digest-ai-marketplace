# Evals

Placeholder for eval scenarios that exercise the `sdd-engineering` pipeline end-to-end.

## Why

A plugin release is only as good as the scenarios it has been tested against. The eval catalog below lists the minimum-viable fixtures a maintainer should run before cutting a new tag.

## Scenario catalog

Each scenario file (`<scenario>/eval.md`) should include:

1. **Setup** — fixture repo state (branch, pre-staged files).
2. **Input** — the natural-language request + any design sources.
3. **Expected artifacts** — the spec file (`docs/specs/.../SPEC-*.md`), the plan file (`docs/plans/<slug>.md`), the diff produced by `run-plan`.
4. **Pass criteria** — per-REQ coverage from `plan-verifier`, zero CRITICAL from `architecture-review:architecture-reviewer`, specific `file:line` assertions in the diff.

## Suggested seed scenarios

- `01-add-field-to-form/` — Small UI change: add an optional field to an existing form. Exercises `implementer` with a single `scope=["web/**"]`.
- `02-new-crud-endpoint/` — New backend endpoint with Zod body + Drizzle persistence. Exercises `implementer` with `scope=["api/**"]` and the `engineering-paved-path:fastify-best-practices` + `engineering-paved-path:response-schema` + `engineering-paved-path:drizzle-orm-patterns` triple.
- `03-full-stack-feature/` — Spec → plan with `packages=["api", "web"]` → two parallel implementers → verifier + architecture-review.
- `04-breaking-contract/` — Plan deliberately introduces a breaking shared-contract change; verify that the architecture reviewer catches the response-schema drift.

## Running an eval

Evals are run manually today. A future release may ship a runner script. For now:

1. Create a fresh fixture repo at the state described in `setup`.
2. Launch Claude Code and invoke `sdd-engineering:spec-creator` with the request.
3. Continue the pipeline through `implementation-planner` → `run-plan`.
4. Compare the produced artifacts against the expected set.

## Contributing an eval

Drop a `<n>-<slug>/eval.md` file and a minimal fixture repo (zipped or submoduled). Keep it under 2 MB. Flag the Claude model + version in the eval header so the result is reproducible.
