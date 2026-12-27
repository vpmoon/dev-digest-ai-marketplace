---
name: response-schema
description: "Reads Fastify route handlers in the current branch's diff and checks that what the server SENDS OUT is as disciplined as what it accepts in — every route has a declared `schema.response`, no handler returns a raw Drizzle row (leaking tenant / audit columns), no hand-rolled error envelope bypasses the shared error module, no `z.unknown()` / `.passthrough()` on public endpoints, no `reply.send(err)` leaking a stack trace. Validates the handler's TypeScript return type against the declared Zod response to catch drift the serializer would silently fix. BLOCKS when a CRITICAL leak ships. Pairs with fastify-best-practices, zod, onion-architecture, security — invoke before opening a pull request or whenever the user asks 'is my response schema right?', 'am I leaking anything?', 'why is my handler shape untyped?'. Trigger terms: response schema, serialize response, missing response schema, raw row leak, reply.send error, error envelope, loose response type, before pull request."
metadata:
  tags: workflow, api, contracts, fastify, zod, pre-pr, severity-gate
---

# Response Schema

A pre-PR check that answers one question: **is the server sending out what it says it does, and nothing more?**

Fastify + `fastify-type-provider-zod` gives you two guarantees for free when both halves are wired — Zod on `body`/`params` rejects bad input *and* Zod on `response` strips extra fields + rejects wrong shapes *before* they hit the wire. Most route files only wire the request half. The handler is on the honour system: a tired day, a hurried refactor, and `return rows` leaks `tenantId` / `createdBy` / `createdAt` to every client parsing that payload. This skill reads each changed route, probes for the ten shapes we already know are landmines, and refuses to green-light a PR that ships one.

## How to configure for your project

| Placeholder | Meaning | Example mapping |
|---|---|---|
| `<route-dir>` | Where Fastify route declarations live | `src/modules/**/routes.ts`, `src/routes/**/*.ts` |
| `<service-dir>` | Where domain services + DTO mappers live | `src/modules/**/service.ts`, `src/modules/**/helpers.ts` |
| `<repository-dir>` | Where Drizzle queries live | `src/modules/**/repository.ts`, `src/db/queries/**` |
| `<shared-contracts-package>` | Where shared Zod schemas live | `src/shared/contracts/`, `@your-org/shared` |
| `<error-envelope-module>` | Single file defining the error envelope + typed errors | `src/platform/errors.ts`, `src/core/errors.ts` |
| `<tenant-column>` | Column that identifies the tenant / workspace | `workspaceId`, `organizationId`, `tenantId` |
| `<audit-columns>` | Internal-only columns never meant for clients | `createdBy`, `createdAt`, `updatedAt`, `*_hash`, `*_token`, `*_secret` |

## When to use

Invoke explicitly. Use it:
- After editing anything under `<route-dir>`, before opening a pull request.
- When the user says *"is my response schema right?"*, *"am I leaking anything?"*, *"should I return the row?"*.
- When a reviewer asks about envelope / wire-format consistency on a specific PR.

Load when the diff touches:
- `<route-dir>` — route declarations.
- `<service-dir>` — if a `to*Dto` mapper changed (handlers often return its result directly).
- `<repository-dir>` — if a row shape changes (routes inheriting the row inherit the leak).
- `<shared-contracts-package>` — if a shared Zod DTO used as the declared response is edited.
- `<error-envelope-module>` — the one `{ error: { code, message, details } }` envelope that every client parses.

Skip:
- Doc-only, `*.test.*`, lockfile, migration-only diffs.
- `/health*` endpoints — deliberately bare `{ status: "ok" }`, exempt.
- SSE stream endpoints (`fastify-sse-v2` manages its own framing — out of scope).

## Core principle

**What the server returns IS the contract.** Request-validation catches bad inputs; response-validation catches bad outputs. Without the second half every handler is one tired commit away from leaking a tenant column to a client that didn't ask for it.

## Step 1 — Detect scope

```sh
git diff --name-only --diff-filter=ACMR origin/main...HEAD
git diff --name-only --diff-filter=ACMR HEAD
git status --porcelain
```

Keep only files matching the boundary globs above. Parse each route file with the TypeScript compiler API and collect every `app.get|post|put|delete|patch(...)` call; extract its path, method, the `schema` option, and the handler function's return type.

For each handler, follow the return value: if it's `return service.foo(...)` or `return repo.bar(...)`, pull the return type of that call. This is how Signal 2 (raw-row leak) gets caught even when the handler itself has no inline shape.

Empty result → emit `NO ROUTE-BEARING FILES IN DIFF` and exit.

## Step 2 — The response-shape taxonomy

| # | Signal | What to find |
|---|---|---|
| 1 | **Missing `schema.response`** | Route declares `schema: { body, params }` with no `response` entry for the 200 status |
| 2 | **Raw-row leak** | Handler returns `repo.getById(...)` / `.list(...)` / `.insert(...)` directly without a `to*Dto` map step |
| 3 | **Internal field in the serialised payload** | Declared or inferred shape contains `<tenant-column>`, an audit column, or a `*_hash` / `*_token` / `*_key` / `*_secret` / `salt` field |
| 4 | **Overly-loose shape** | Response schema uses `z.unknown()`, `z.any()`, `.passthrough()`, `.catchall(z.any())`, or `z.object({}).passthrough()` where a concrete shape exists |
| 5 | **Success/error branch mismatch** | Handler returns `{ foo }` on one branch and `{ bar }` on another with no discriminated-union schema |
| 6 | **Hand-rolled error envelope** | `reply.send({ error: "..." })` / `reply.status(422).send("bad")` instead of `throw new AppError(...)` — bypasses the envelope declared in `<error-envelope-module>` |
| 7 | **204 route with a body** | `reply.status(204).send({...})`, or a 204 handler with a declared response body |
| 8 | **Status-code-specific schema missing** | Route emits non-2xx responses with payload (e.g. 422 validation details, 404 not-found) but only the 200 schema is declared |
| 9 | **`reply.send(err)` of a caught error** | `catch (err) { reply.send(err) }` — passes the raw `Error` to `reply`, leaking the stack / internal message to the client |
| 10 | **Shape mismatch: array vs single** | Schema says `z.array(X)` but handler conditionally returns a single `X`, or vice versa — the serializer silently coerces or 500s |

Add a finding only when the probe matches in the diff.

## Step 3 — TS-type cross-check

For every route with a declared `schema.response[200] = SomeZod`, also check that the handler's inferred TypeScript return type is assignable to `z.infer<typeof SomeZod>`. Use the TS compiler API's `TypeChecker.getReturnTypeOfSignature(handlerSignature)` and compare its shape against the schema's `.shape`. Flag any object key that is in the TS return but not in the schema (dropped silently) OR in the schema but not in the TS return (populated as `undefined`).

Report as part of Signal 2 or Signal 10 depending on which side has the extra key.

## Step 4 — Severity grading

| Severity | Trigger |
|---|---|
| **CRITICAL** | Signal 2 or 3 where the leaking row is in a tenant-scoped table (has `<tenant-column>`) AND the route is reachable by a client. Also: Signal 9 unconditionally. Also: any secrets-adjacent surface emitting an untyped response. |
| **HIGH** | Signal 1 on a NEW route; Signal 6 (bypassing the error envelope); Signal 4 on a public endpoint; Signal 5; Signal 3 on a route that's internal-only. |
| **MEDIUM** | Signal 1 on an existing route the diff only touches incidentally; Signal 8; Signal 10; Signal 2 when the mapper exists but was forgotten only on the 404/422 branch. |
| **INFO** | Signal 7 (204 with body — cosmetic); Signal 4 on an internal-only route. |

Pick the higher when two apply. When uncertain between HIGH and CRITICAL, prefer CRITICAL.

## Step 5 — Suggest a fix per signal

Snippets ≤ 10 lines. Don't write to disk — propose inline.

- **Signal 1** → declare with the shared DTO:
  ```ts
  app.get("/items", {
    schema: { response: { 200: z.array(ItemDto) } },
  }, async (req) => service.list(tenantId));
  ```

- **Signal 2** → route through the mapper:
  ```ts
  const rows = await repo.list(tenantId);
  return rows.map(toItemDto);            // yes
  // return rows;                        // no — leaks internal columns
  ```

- **Signal 3** → split the DTO: `Item` (public) vs `ItemInternal` (never serialised). Map it at the service layer.

- **Signal 4** → pick the concrete contract. If the shape really is dynamic, use a discriminated union keyed by a `kind` field, not `.passthrough()`.

- **Signal 5** → declare a discriminated-union success shape, OR move the error branch to `throw new AppError(...)`.

- **Signal 6** → throw a typed error, let the global handler serialise:
  ```ts
  throw new NotFoundError("Item not found");            // yes
  // reply.status(404).send({ error: "..." });          // no
  ```

- **Signal 8** → add the non-2xx schemas; promote the envelope to a shared Zod export:
  ```ts
  // <shared-contracts-package>/errors.ts
  export const ApiErrorBody = z.object({
    error: z.object({
      code: z.string(),
      message: z.string(),
      details: z.unknown().optional(),
    }),
  });
  schema: { response: { 200: ItemDto, 404: ApiErrorBody, 422: ApiErrorBody } }
  ```

- **Signal 9** → re-throw, never serialise the raw error:
  ```ts
  try { await service.foo() } catch (err) { throw err; }  // yes
  // catch (err) { reply.send(err); }                     // no — leaks stack
  ```

- **Signal 10** → match the schema literally, or wrap at the handler's edge: `return [result];` when schema is `z.array(X)`.

## Step 6 — Verdict & merge gate

- `MERGE BLOCKED` — any CRITICAL. State the exact `file:line`, the route, and the leaking field name. Override is recorded verbatim.
- `READY — WITH GAPS` — ≥ 1 HIGH, zero CRITICAL. Surface the HIGH list + fix snippets.
- `READY` — only MEDIUM / INFO / clean.

## Step 7 — Report format

Emit one Markdown block.

```
# Response Schema — <branch> vs main

## Scope
- Route files changed: 2
  - src/modules/items/routes.ts   (6 routes, 4 declared response, 2 missing)
  - src/modules/users/routes.ts   (9 routes, 0 missing — touched incidentally)

## Findings
| Severity | File:Line | Route | Signal | Fix |
| CRITICAL | src/modules/items/routes.ts:65 | GET /items | #2 raw-row leak | map through toItemDto; see §Fixes |
| CRITICAL | src/modules/items/routes.ts:81 | POST /items | #9 reply.send(err) | throw err instead |
| HIGH     | src/modules/items/routes.ts:95 | PUT /items/:id | #1 no schema.response | declare 200 = ItemDto |
| MEDIUM   | src/modules/items/routes.ts:120 | POST /items/import | #8 missing 422 schema | add { 422: ApiErrorBody } |

## Verdict
MERGE BLOCKED — 2 CRITICAL, 1 HIGH, 1 MEDIUM
```

## Non-goals

- **Not a schema generator.** Doesn't infer / write Zod schemas for you.
- **Not an OpenAPI tool.** Pair with `@fastify/swagger` separately.
- **Not a replacement for `fastify-best-practices`.** That skill covers hooks, plugins, encapsulation — this one is laser-focused on the response half of schema-first routes.
- **Not a security scanner.** Pair with `security` for OWASP checks.
- **Not a runtime request recorder.** Static diff analysis only.
- **Does not cover SSE event payload shapes.**
- **Does not open the PR.**

## Pairs with

- [`fastify-best-practices`](../fastify-best-practices/SKILL.md) — invokes this skill as a sub-check when the diff touches a route.
- [`zod`](../zod/SKILL.md) — complementary on the shape of the Zod schema itself.
- [`onion-architecture`](../onion-architecture/SKILL.md) — a handler returning a raw row AND skipping `to*Dto` usually ALSO leaks the repository past the service layer.
- [`security`](../security/SKILL.md) — overlapping on Signals 3 and 9.
