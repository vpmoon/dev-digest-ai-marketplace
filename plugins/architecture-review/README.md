# architecture-review

An evidence-grounded, read-only architecture reviewer agent for Claude Code. Audits a diff range or a named module against standard architectural invariants: the dependency rule (onion), ports / adapters split, composition-root discipline, response-schema discipline, and module cohesion. Every finding cites `file:line` proof — no vague recommendations.

## What you get

- **Agent `architecture-reviewer`** — read-only. Runs after implementers return and before the parent accepts the diff. Reports findings grouped by severity (CRITICAL / MAJOR / MINOR / INFO), each pinned to a specific skill rule with concrete evidence.

## Install

```bash
claude plugin marketplace add vpmoon/dev-digest-ai-marketplace
claude plugin install architecture-review@dev-digest-ai-marketplace
```

## Dependencies

| Plugin | Version | Why |
|---|---|---|
| [`engineering-paved-path`](../engineering-paved-path/README.md) | `^1.0.0` | The `architecture-reviewer` agent invokes `onion-architecture`, `response-schema`, `fastify-best-practices`, `drizzle-orm-patterns`, `postgresql-table-design`, `zod`, and `security` skills to form its findings. Without those skills the agent has no rules to evaluate. |

When you install `architecture-review`, Claude Code pulls `engineering-paved-path` automatically.

## Quick start

Pass the agent one of:

- A plan file path (if you use SDD),
- A diff range (`main...HEAD`),
- A module / directory path.

```
> Use the architecture-review:architecture-reviewer agent to audit main...HEAD.
```

The agent returns a structured Markdown report. The parent decides the next action — no auto-merge, no auto-fix.

## Capabilities

| Aspect | Value |
|---|---|
| Tools | `Read`, `Grep`, `Glob`, `Bash` (read-only allowlist), `Skill` |
| Writes | Never |
| Spawns sub-agents | Never |
| Severity classification | Pinned to skill-rule output (CRITICAL / MAJOR / MINOR / INFO) |
| Evidence | Every finding has a `file:line` citation + the specific rule it violated |

## Configure for your project

Pass optional parameters in the invocation prompt:

- `composition_root` — e.g. `src/bootstrap/container.ts`. If omitted, the composition-root axis is skipped.
- `shared_contracts_path` — directory for shared Zod schemas / port interfaces.
- `packages` — list of package roots to group findings by (`["server", "client", "core"]`).

## How it fits with other plugins

- **Depends on** `engineering-paved-path` (see above).
- Called by `sdd-engineering:run-plan` after implementers return, in parallel with `sdd-engineering:plan-verifier`.
- Safe to call standalone on any PR.

## License

MIT — see [LICENSE](./LICENSE).

## Changelog

See [CHANGELOG.md](./CHANGELOG.md).
