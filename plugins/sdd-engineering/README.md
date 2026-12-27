# sdd-engineering

Spec Driven Development pipeline for Claude Code. One install, one end-to-end flow: feature request → spec → plan → implementation → verification. Four agents + two orchestrating skills, built on three dependency plugins.

## What you get

- **4 agents** — `spec-creator`, `implementation-planner`, `implementer`, `plan-verifier`.
- **2 skills** — `run-plan` (orchestrates implementation + verification + fix loop), `workflow-retro` (post-run retrospective).

## Install

```bash
claude plugin marketplace add vpmoon/dev-digest-ai-marketplace
claude plugin install sdd-engineering@dev-digest-ai-marketplace
```

Dependencies are pulled automatically.

## Dependencies

| Plugin | Why |
|---|---|
| [`engineering-paved-path`](../engineering-paved-path/README.md) | The `implementer` agent invokes framework / testing / architecture skills; `implementation-planner` embeds them into each step. |
| [`research-tools`](../research-tools/README.md) | `spec-creator` spawns `research-tools:researcher` to gather module notes + existing contracts. |
| [`architecture-review`](../architecture-review/README.md) | `run-plan` invokes `architecture-review:architecture-reviewer` in parallel with `plan-verifier`. |

## The flow

```
user feature request
       │
       ▼
  [ spec-creator ]  ←── design sources, AskUserQuestion rounds
       │ writes ${spec_output_dir}/<module>/SPEC-<timestamp>-<slug>.md
       ▼
   [ implementation-planner ] ── writes ──▶ ${plan_output_dir}/<slug>.md
                                              │
                                              ▼
                        ┌─── [ run-plan ] ───────────────────┐
                        │                                     │
                        │  for each entry in ## Packages:     │
                        │    launch [ implementer ]           │
                        │    in parallel with scope=<globs>   │
                        │                                     │
                        │  wait for all; then in parallel:    │
                        │    [ plan-verifier ]                │
                        │    [ architecture-review:           │
                        │       architecture-reviewer ]       │
                        │                                     │
                        │  if CRITICAL / MAJOR → fix loop     │
                        │    (max 3 rounds)                   │
                        └──────────────┬──────────────────────┘
                                       ▼
                               [ workflow-retro ]
                                       │
                                       ▼
                               final report
```

## Agents

### [`spec-creator`](./agents/spec-creator.md)

- **Input**: feature description + optional design sources (URLs or file paths).
- **Output**: a structured spec at `${spec_output_dir}/<module>/SPEC-<slug>-<YYYY-MM-DD-HHMM>.md`.
- Uses EARS acceptance criteria, traceability matrix (US → AC → EC), NFR hints, verification hints.
- Spawns `research-tools:researcher` to gather context before writing.
- **Configurable**: `spec_output_dir` (default `docs/specs`), `module_hint` (optional).

### [`implementation-planner`](./agents/implementation-planner.md)

- **Input**: a spec file path, OR a feature request + optional requirements.
- **Output**: a plan at `${plan_output_dir}/<slug>.md` with `## Requirements`, `## Contracts`, `## Packages` + per-scope `## <Scope> steps`, `## Skills to invoke`, `## Validation`.
- **Configurable**: `plan_output_dir` (default `docs/plans`), `spec_input_dir` (default `docs/specs`), `packages` (list of package roots — determines per-scope step sections).

### [`implementer`](./agents/implementer.md)

- **Input**: `plan_path` + `scope` (array of writable globs) + optional `shared_contracts_path`.
- Executes the steps for the given scope in dependency order. Invokes `engineering-paved-path:<skill>` per step. Writes code. Self-verifies.
- Multiple invocations with different `scope` arrays run in parallel.
- Strict mode: on any skill-vs-plan conflict or triggered red-flag, STOP and report.

### [`plan-verifier`](./agents/plan-verifier.md)

- **Input**: `plan_path` + optional diff range.
- Read-only. Walks every REQ-N and every step; reports SATISFIED / PARTIAL / UNSATISFIED / BLOCKED for each.
- Every finding has `file:line` evidence.

## Skills

### [`run-plan`](./skills/run-plan/SKILL.md)

End-to-end orchestrator. Given a plan path:

1. Parse `## Packages` (or fall back to a single `## Implementation steps`).
2. For each package, invoke `sdd-engineering:implementer` with the right `scope`. Launch in parallel.
3. When all implementers return, invoke `sdd-engineering:plan-verifier` and `architecture-review:architecture-reviewer` in parallel.
4. On CRITICAL / MAJOR findings: loop back to implementer with the fix list. Max 3 rounds.

### [`workflow-retro`](./skills/workflow-retro/SKILL.md)

Post-run retrospective. Reconstructs the agent timeline, measures token spend, identifies duplication / rework / blocked steps / prompt-quality issues. Surfaces learning candidates for the project's documentation.

## Quick start

Spec → plan → run:

```
> Use sdd-engineering:spec-creator to write a spec for the following feature:
> "Add a dark-mode toggle to the settings page."
>
> Design source: Figma link + ../../design/dark-mode.md

# Once the spec is written:
> Use sdd-engineering:implementation-planner on the spec you just wrote.
> packages: ["web", "api"]

# Once the plan is written:
> Use sdd-engineering:run-plan on the plan.
```

## Configure for your project

The pipeline is parameterized. Open each agent / skill to see its inputs:

| Knob | Where | Default |
|---|---|---|
| `spec_output_dir` | `spec-creator` | `docs/specs` |
| `plan_output_dir` | `implementation-planner` | `docs/plans` |
| `spec_input_dir` | `implementation-planner` | `docs/specs` |
| `packages` | `implementation-planner`, `run-plan` | inferred from the repo if omitted |
| `scope` | `implementer` | required per invocation |
| `shared_contracts_path` | `implementer` | optional |

## Evals

See [`docs/evals/`](./docs/evals/) for eval stubs you can run to validate a release.

## License

MIT — see [LICENSE](./LICENSE).

## Changelog

See [CHANGELOG.md](./CHANGELOG.md).
