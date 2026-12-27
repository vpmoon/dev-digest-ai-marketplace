# engineering-paved-path

An opinionated "paved path" of 17 Claude Code skills for teams building TypeScript apps on React / Next.js / Fastify / Drizzle / Zod. Install one plugin, get a consistent set of pre-PR review checks and best-practice references across the whole stack.

## Install

```bash
claude plugin marketplace add vpmoon/dev-digest-ai-marketplace
claude plugin install engineering-paved-path@dev-digest-ai-marketplace
```

No dependencies — this plugin is a leaf and safe to install standalone.

## What's inside

18 skills, grouped by concern:

### React

| Skill | Purpose |
|---|---|
| [`react-best-practices`](./skills/react-best-practices/SKILL.md) | Modern React component and hook patterns (2025–26). |
| [`react-code-structure`](./skills/react-code-structure/SKILL.md) | File placement, folder layout, barrel files, RSC boundaries. |
| [`react-testing-library`](./skills/react-testing-library/SKILL.md) | RTL + Vitest patterns, query priority, userEvent, async. |

### Next.js

| Skill | Purpose |
|---|---|
| [`next-best-practices`](./skills/next-best-practices/SKILL.md) | Next.js App Router, RSC, async APIs, metadata, error handling. |

### Fastify + DB + Validation

| Skill | Purpose |
|---|---|
| [`fastify-best-practices`](./skills/fastify-best-practices/SKILL.md) | Fastify server lifecycle, plugins, JSON Schema, auth, CORS. |
| [`drizzle-orm-patterns`](./skills/drizzle-orm-patterns/SKILL.md) | Drizzle ORM schema, CRUD, relations, transactions, migrations. |
| [`postgresql-table-design`](./skills/postgresql-table-design/SKILL.md) | PostgreSQL schema design, indexing, constraints, performance. |
| [`zod`](./skills/zod/SKILL.md) | Zod schema validation, `z.infer`, `safeParse`, error handling. |

### Architecture

| Skill | Purpose |
|---|---|
| [`onion-architecture`](./skills/onion-architecture/SKILL.md) | Dependency rule, ports/adapters, composition root for a Fastify backend. |
| [`response-schema`](./skills/response-schema/SKILL.md) | Pre-PR check: every Fastify route declares `schema.response`, no raw-row leaks, no hand-rolled error envelopes. |

### Testing (pre-PR gates)

| Skill | Purpose |
|---|---|
| [`edge-cases`](./skills/edge-cases/SKILL.md) | Flags semantic test gaps — null / empty / boundary / error path. |
| [`flaky-tests`](./skills/flaky-tests/SKILL.md) | Catches non-determinism in Vitest suites — real timers, wall-clock, un-awaited async, DB-state leaks. |
| [`uncovered-branches`](./skills/uncovered-branches/SKILL.md) | V8 branch coverage against the current diff with per-gap test skeletons. |
| [`over-mocking`](./skills/over-mocking/SKILL.md) | Detects tautological tests where assertions only verify the mocks. |

### Meta

| Skill | Purpose |
|---|---|
| [`typescript-expert`](./skills/typescript-expert/SKILL.md) | Type-level programming, strict mode, monorepo management, migration. |
| [`security`](./skills/security/SKILL.md) | OWASP Top 10:2025 security patterns (React, Express, MongoDB, JWT). |
| [`mermaid-diagram`](./skills/mermaid-diagram/SKILL.md) | Create Mermaid diagrams (flowcharts, sequences, ER, state machines). |
| [`commit-message-conventions`](./skills/commit-message-conventions/SKILL.md) | Conventional Commits 1.0 reference + anti-pattern checker. |

## Quick start

Skills activate by trigger term. In a Claude Code session:

```
> write a Fastify route that lists widgets paginated by cursor
```

Claude will invoke `fastify-best-practices`. If the route handler returns a Drizzle row directly, `response-schema` will fire on the pre-PR gate and report the leak.

To invoke explicitly:

```
> Use the onion-architecture skill to review this PR for layer violations.
```

## Configure for your project

Each "architecture" and "testing" skill uses placeholders instead of hard-coded paths. Open the skill's `SKILL.md`, read the "How to configure for your project" table at the top, and map:

- `<module-dir>` → your feature folder (e.g. `src/modules/`, `src/features/`).
- `<adapters-dir>` → your integration layer (e.g. `src/adapters/`, `src/infra/`).
- `<composition-root>` → your DI wiring file (e.g. `src/bootstrap/container.ts`).
- `<shared-contracts-package>` → where Zod schemas live.
- `<tenant-column>` → the column that identifies your tenant / workspace (`tenantId`, `organizationId`, …).
- `<critical-security-module>` → paths where a missing edge is CRITICAL.

The generic framework skills (`react-*`, `next-*`, `fastify-*`, `drizzle-*`, `postgresql-*`, `zod`, `typescript-*`, `security`, `mermaid-*`) need no configuration.

## How it fits with other plugins

- `architecture-review@dev-digest-ai-marketplace` depends on this plugin — its generic `architecture-reviewer` agent invokes `onion-architecture` and `response-schema` as its backbone.
- `sdd-engineering@dev-digest-ai-marketplace` transitively depends on this plugin — its `implementer` agent invokes the right skill for each step in a plan.

## Attribution

Several skills originated as community resources and were adapted here:

| Skill | Upstream |
|---|---|
| `drizzle-orm-patterns` | [giuseppe-trisciuoglio/developer-kit](https://github.com/giuseppe-trisciuoglio/developer-kit) |
| `fastify-best-practices` | [mcollina/skills](https://github.com/mcollina/skills) |
| `next-best-practices` | [vercel-labs/next-skills](https://github.com/vercel-labs/next-skills) |
| `postgresql-table-design` | [wshobson/agents](https://github.com/wshobson/agents) |
| `typescript-expert` | [sickn33/antigravity-awesome-skills](https://github.com/sickn33/antigravity-awesome-skills) |
| `zod` | [pproenca/dot-skills](https://github.com/pproenca/dot-skills) |

The rest (`onion-architecture`, `response-schema`, `edge-cases`, `flaky-tests`, `uncovered-branches`, `over-mocking`, `react-*`, `security`, `mermaid-diagram`) are maintained inside this marketplace.

## License

MIT — see [LICENSE](./LICENSE).

## Changelog

See [CHANGELOG.md](./CHANGELOG.md).
