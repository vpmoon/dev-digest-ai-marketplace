---
name: onion-architecture
description: "Enforces Onion / Clean architecture in a Fastify + Drizzle + Zod + TypeScript backend. Use when adding a module, route, service, repository, adapter, or wiring in the DI container. Codifies the dependency rule (outer depends on inner, never reverse), the ports-in-shared / impl-in-adapters pattern, repository isolation of Drizzle, Zod at the edge as the DTO boundary, and a single composition root. Trigger terms: onion architecture, clean architecture, hexagonal, ports and adapters, dependency rule, composition root, repository pattern, DI container, domain service, adapter, module boundary."
metadata:
  tags: architecture, onion, clean, hexagonal, fastify, drizzle, zod, typescript, backend, ports-adapters, dependency-inversion
---

# Onion Architecture — Fastify Backend

## How to configure for your project

This skill uses placeholders that map to your project's layout. Pick one mapping and stay consistent:

| Placeholder | Meaning | Example mapping |
|---|---|---|
| `<module-dir>` | Where feature modules live | `src/modules/`, `src/features/` |
| `<adapters-dir>` | Where external-integration adapters live | `src/adapters/`, `src/infra/` |
| `<platform-dir>` | Where cross-cutting infra lives | `src/platform/`, `src/core/` |
| `<composition-root>` | Single file that constructs every adapter | e.g. `src/bootstrap/container.ts` |
| `<shared-contracts-package>` | Where Zod schemas + port interfaces live | `src/shared/`, `@your-org/shared` |

Throughout this skill, read the placeholders as pointers to your actual paths.

## When to use

Load this skill before:
- Creating or modifying anything in `<module-dir>`, `<adapters-dir>`, or `<platform-dir>`.
- Adding a new external integration (LLM, HTTP API, git, storage).
- Adding a Drizzle query in a module.
- Reviewing a PR that touches cross-layer boundaries.
- Discussing "where should this code live?"

Skip for: pure frontend work, scripts, documentation-only changes.

## Core principle

**Dependencies point inward.** Outer rings depend on interfaces defined by inner rings. The domain never knows about Fastify, Drizzle, or any third-party SDK.

```
             ┌──────────────────────────────────────────┐
             │ Infrastructure / UI                      │  ← outermost
             │   <adapters-dir>/{llm,http,git,…}        │
             │   Fastify routes, Drizzle queries        │
             │  ┌────────────────────────────────────┐  │
             │  │ Application services               │  │
             │  │   <module-dir>/*/routes.ts         │  │
             │  │   <platform-dir>/jobs.ts           │  │
             │  │  ┌──────────────────────────────┐  │  │
             │  │  │ Domain services              │  │  │
             │  │  │   <module-dir>/*/service.ts  │  │  │
             │  │  │  ┌────────────────────────┐  │  │  │
             │  │  │  │ Domain core            │  │  │  │  ← innermost
             │  │  │  │ <shared-contracts-pkg> │  │  │  │
             │  │  │  │ pure helpers           │  │  │  │
             │  │  │  └────────────────────────┘  │  │  │
             │  │  └──────────────────────────────┘  │  │
             │  └────────────────────────────────────┘  │
             │   Composition root: <composition-root>   │
             └──────────────────────────────────────────┘
```

## Layer map

| Ring | Location | Imports from | Never imports |
|---|---|---|---|
| **Domain core** | `<shared-contracts-package>` (Zod contracts, port interfaces), pure helpers | stdlib only | Fastify, Drizzle, `fs`, HTTP clients, any adapter |
| **Domain services** | `<module-dir>/*/service.ts` | core, ports (interfaces) | adapters, Fastify, `db` client directly |
| **Application services** | `<module-dir>/*/routes.ts` handlers, `<platform-dir>/jobs.ts` | domain + ports | adapter concrete classes |
| **Infrastructure** | `<adapters-dir>/*`, `<module-dir>/*/repository.ts`, Fastify plugins | adapter SDKs, Drizzle, `db` | other adapters directly (go via port) |
| **Composition root** | `<composition-root>` | everything | *(it wires)* |

## Rules at a glance

1. **No inward adapter imports.** Service files import only from `<shared-contracts-package>` interfaces, never `<adapters-dir>/*`.
2. **Ports live in `<shared-contracts-package>`.** Every adapter implements an interface from there — e.g. `LLMProvider`, `HttpClient`, `GitClient`, `StorageProvider`, `AuthProvider`.
3. **Repositories own Drizzle.** `<module-dir>/*/repository.ts` is the only place a module touches `db`. Services receive the repo, never the raw `Db`. Routes never touch Drizzle.
4. **Zod schemas are the DTO boundary.** Parse at the edge via `fastify-type-provider-zod`; hand validated DTOs into services. Domain types are `z.infer<typeof schema>` — never duplicated by hand.
5. **One composition root.** All `new SomeAdapter()` lives in `<composition-root>`. Tests swap via a `ContainerOverrides` type.
6. **`<shared-contracts-package>` stays pure.** No Fastify, no Drizzle, no network, no filesystem.
7. **Cross-module calls go through the container.** Module A uses `container.someService`, not `import from ../../moduleB/internal`.
8. **Enforcement: dependency-cruiser.** The ruleset in `rules/enforcement.md` is mechanically checkable; wire it into CI.

## Reading order

- New to the codebase? [`rules/layers.md`](rules/layers.md) → [`rules/ports-adapters.md`](rules/ports-adapters.md) → [`examples.md`](examples.md)
- Adding a module? [`rules/routes.md`](rules/routes.md) → [`rules/repositories.md`](rules/repositories.md) → [`rules/container-di.md`](rules/container-di.md)
- Adding an integration? [`rules/ports-adapters.md`](rules/ports-adapters.md) → [`rules/container-di.md`](rules/container-di.md)
- Setting up CI checks? [`rules/enforcement.md`](rules/enforcement.md)
- Looking up a source? [`references.md`](references.md)

## Rule files

- [rules/layers.md](rules/layers.md) — the five rings, mapping table, forbidden imports
- [rules/ports-adapters.md](rules/ports-adapters.md) — interface in `<shared-contracts-package>`, impl in `<adapters-dir>/*`
- [rules/repositories.md](rules/repositories.md) — Drizzle isolation, service↔repo contract
- [rules/routes.md](rules/routes.md) — Fastify as application layer, Zod at the edge
- [rules/container-di.md](rules/container-di.md) — composition root, `ContainerOverrides` for tests
- [rules/enforcement.md](rules/enforcement.md) — dependency-cruiser onion ruleset

## Non-goals

- Not a rewrite. If your project is ~80% aligned, this skill codifies and defends the structure incrementally.
- No DDD aggregates / entities ceremony — Zod types are your value objects.
- No framework-agnostic use-case classes. Fastify route handlers *are* the application layer here.
- No Nest-style decorators or `InversifyJS`. A hand-rolled `Container` is the recommended DI mechanism.
