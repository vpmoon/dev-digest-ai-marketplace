# SPEC — Claude Code plugin split for DevDigest

## Context

The DevDigest repo (`neoversity-devdigest/dev-digest`) has a working Claude Code setup: **10 agents + 25 skills** living under local `.claude/`. Most of this is generic and can become reusable plugins in this marketplace (`vpmoon/dev-digest-ai-marketplace`), with DevDigest becoming just one consumer.

Goal — four plugins in this repo:

- `engineering-paved-path` — generic skills (React, Next.js, Fastify, architecture, testing, security).
- `research-tools` — read-only `researcher` agent.
- `architecture-review` — generalized `architecture-reviewer` agent.
- `sdd-engineering` — Spec Driven Development pipeline (spec → plan → implement → verify) with 4 agents + `run-plan` + `workflow-retro`. Depends on the three above.

Invariants from the slides (Steps 2–5):

- Do **not** carry over: product specs, secrets, cache, DevDigest-specific instructions.
- Supporting scripts resolve via `${CLAUDE_SKILL_DIR}`, not `.claude/skills/`.
- Skills are invoked by namespace: `engineering-paved-path:react-best-practices`.
- Each plugin owns its own `name`, `version`, `author`, `repository`, `license`.
- `sdd-engineering/plugin.json` declares 3 dependencies.
- The catalog state is pinned by a commit + a `<plugin>--v<version>` tag.

The target marketplace already contains `.claude-plugin/marketplace.json`, `docs/PLUGIN-GUIDELINES.md`, and `docs/RELEASES.md`. This spec is **fully** aligned with them.

---

## 1. Contents of each plugin

### 1.1 `engineering-paved-path` (dependency)

Generic skills — all are copied from DevDigest `.claude/skills/` and adapted to the marketplace convention (`skill.md` → `SKILL.md`).

| Category | Skill | Source (DevDigest) | Transformation |
|---|---|---|---|
| React | `react-best-practices` | `.claude/skills/react-best-practices/skill.md` | copy as-is |
| React | `react-code-structure` | `.claude/skills/react-code-structure/skill.md` | copy as-is |
| React | `react-testing-library` | `.claude/skills/react-testing-library/skill.md` | copy as-is |
| Next | `next-best-practices` | `.claude/skills/next-best-practices/skill.md` | copy as-is |
| Fastify | `fastify-best-practices` | `.claude/skills/fastify-best-practices/skill.md` | copy as-is |
| DB | `drizzle-orm-patterns` | `.claude/skills/drizzle-orm-patterns/skill.md` | copy as-is |
| DB | `postgresql-table-design` | `.claude/skills/postgresql-table-design/skill.md` | copy as-is |
| Validation | `zod` | `.claude/skills/zod/skill.md` | copy as-is |
| TS | `typescript-expert` + `scripts/ts_diagnostic.py` | `.claude/skills/typescript-expert/` | copy + rewrite path to `${CLAUDE_SKILL_DIR}/typescript-expert/scripts/ts_diagnostic.py` |
| Diagrams | `mermaid-diagram` | `.claude/skills/mermaid-diagram/skill.md` | copy as-is |
| Architecture | `onion-architecture` | `.claude/skills/onion-architecture/skill.md` | **generalize** (§3.1) |
| Architecture | `response-schema` | `.claude/skills/response-schema/skill.md` | **generalize** (§3.1) |
| Testing | `edge-cases` | `.claude/skills/edge-cases/skill.md` | generalize (strip DevDigest CRITICAL examples) |
| Testing | `flaky-tests` | `.claude/skills/flaky-tests/skill.md` | generalize |
| Testing | `uncovered-branches` | `.claude/skills/uncovered-branches/skill.md` | generalize |
| Testing | `over-mocking` | `.claude/skills/over-mocking/skill.md` | generalize |
| Security | `security` | `.claude/skills/security/skill.md` | copy as-is |

### 1.2 `research-tools` (dependency)

| Agent | Source | Transformation |
|---|---|---|
| `researcher` | `.claude/agents/researcher.md` | copy as-is (no DevDigest paths in the body) |

### 1.3 `architecture-review` (dependency)

| Agent | Source | Transformation |
|---|---|---|
| `architecture-reviewer` | `.claude/agents/architecture-reviewer.md` | **generalize** — drop the `INJECTION_GUARD` check (`reviewer-core/src/prompt.ts`), the `grounding` check (`reviewer-core/src/grounding.ts`), and the hard-coded `server/src/platform/container.ts`. Keep the abstract checks: dependency rule, ports/adapters split, composition-root discipline, response-schema discipline, module cohesion. Add an optional `composition_root` parameter. |

### 1.4 `sdd-engineering` (depends on all three above)

| Component | Source | Transformation |
|---|---|---|
| Agent `spec-creator` | `.claude/agents/spec-creator.md` | generalize (§3.2). Sub-researcher call → `research-tools:researcher`. |
| Agent `implementation-planner` | `.claude/agents/implementation-planner.md` | generalize (§3.2). |
| Agent `implementer` | `.claude/agents/implementer-backend.md` + `.claude/agents/implementer-ui.md` | **merge into one** agent (the Step-2 slide says `implementer`, not two). Parameters: `scope` (writable globs), `plan_path`, optional `shared_contracts_path`. DevDigest configures scope on its side. |
| Agent `plan-verifier` | `.claude/agents/plan-verifier.md` | copy as-is. |
| Skill `run-plan` | `.claude/skills/impl/skill.md` | **rename** `impl → run-plan` (per the slide). Update the orchestration: implementer → plan-verifier ∥ `architecture-review:architecture-reviewer`. |
| Skill `workflow-retro` | `.claude/skills/workflow-retrospective/skill.md` | rename to `workflow-retro`. |
| Docs | new | `README.md`, `CHANGELOG.md`, `docs/evals/README.md` (evals stubs, per the Step-4 slide). |

**Explicitly NOT transferred** (per the Step-2 slide):

- `docs/specs/**` / `docs/plans/**` from DevDigest.
- Secrets handling (`~/.devdigest/secrets.json`, `server/src/adapters/secrets/`).
- Cache (`skills-lock.json`, MCP cache).
- DevDigest-specific policy skills: `pr-self-review`, `breaking-change`, `deprecation-policy`, `semver-discipline`, `engineering-insights`.
- Agents that stay DevDigest-local: `test-writer`, `doc-writer` (they are not listed among the components to extract on the Step-2 slide; the `sdd-engineering` pipeline stops after verify, matching DevDigest's existing `sdd-run`).
- MCP server (`.mcp.json`).
- Everything from `server/src/vendor/shared/` (DevDigest-specific Zod contracts).

---

## 2. Dependency graph (Step 3)

```
engineering-paved-path  (^1.0.0)     ← leaf (no deps)
research-tools          (^1.0.0)     ← leaf (no deps)
            ▲
            │  dependsOn ^1.0.0
            │  (architecture-reviewer calls onion-architecture,
            │   response-schema, dependency-rule skills)
            │
architecture-review     (^1.0.0)  ──▶  engineering-paved-path
            ▲
            │
            │  dependsOn ^1.0.0
            │
sdd-engineering         (^1.0.0)  ──▶  engineering-paved-path
                                        research-tools
                                        architecture-review
```

- `engineering-paved-path` and `research-tools` are leaves.
- `architecture-review` depends on `engineering-paved-path` because the `architecture-reviewer` agent invokes `onion-architecture`, `response-schema`, and the testing/typing skills to form its findings. Without that dependency the agent is unusable.
- `sdd-engineering` depends on all three.
- Every `plugin.json` declares dependencies as an array of strings `"<plugin>@dev-digest-ai-marketplace"` (per `docs/PLUGIN-GUIDELINES.md` §Dependencies).
- A MAJOR bump in any dependency forces a deliberate dependent bump and a re-declaration of the allowed version.

### 2.1 Visualized graphs

**Slide-style ASCII overview (everything at a glance):**

```
          ┌────────────────────────────┐  ┌────────────────────────────┐  ┌────────────────────────────┐
          │  engineering-paved-path    │  │      research-tools        │  │     architecture-review    │
          │         v1.0.0             │  │         v1.0.0             │  │         v1.0.0             │
          ├────────────────────────────┤  ├────────────────────────────┤  ├────────────────────────────┤
          │ 17 skills:                 │  │ 1 agent:                   │  │ 1 agent:                   │
          │  • React (×3)              │  │  • researcher              │  │  • architecture-reviewer   │
          │  • Next.js                 │  │    (read-only, no writes)  │  │    (generic — no DevDigest │
          │  • Fastify + Drizzle +     │  │                            │  │     grounding / injection  │
          │    Postgres + Zod (×4)     │  │                            │  │     guard hard-codes)      │
          │  • onion-architecture      │  │                            │  │                            │
          │  • response-schema         │  │                            │  │                            │
          │  • Testing (×4)            │  │                            │  │                            │
          │  • TS / Security /         │  │                            │  │                            │
          │    Mermaid (×3)            │  │                            │  │                            │
          └────────────▲───────────────┘  └─────────────▲──────────────┘  └─────────────▲──────────────┘
                       │                                │                               │
                       │                                │  dependsOn ^1.0.0             │
                       └────────────────┬───────────────┴───────────────┬───────────────┘
                                        │                               │
                     ┌──────────────────┴───────────────────────────────┴──────────────────┐
                     │                      sdd-engineering v1.0.0                         │
                     ├─────────────────────────────────────────────────────────────────────┤
                     │ 4 agents:                                                           │
                     │  • spec-creator            (spec → docs/specs/)                     │
                     │  • implementation-planner  (spec → docs/plans/)                     │
                     │  • implementer             (plan → code; backend + UI merged,       │
                     │                             scope via input parameter)              │
                     │  • plan-verifier           (code → verdict matrix)                  │
                     │                                                                     │
                     │ 2 skills:                                                           │
                     │  • run-plan      (impl orchestrator — implementer → verify ∥ arch)  │
                     │  • workflow-retro(post-run retrospective)                           │
                     │                                                                     │
                     │ Internally calls:                                                   │
                     │    research-tools:researcher                                        │
                     │    architecture-review:architecture-reviewer                        │
                     │    engineering-paved-path:<skill>                                   │
                     └─────────────────────────────▲───────────────────────────────────────┘
                                                   │
                                                   │  claude plugin install
                                                   │  sdd-engineering@dev-digest-ai-marketplace
                                                   │  (the 3 dependencies are pulled in automatically)
                                                   │
                     ┌─────────────────────────────┴───────────────────────────────────────┐
                     │             DevDigest (neoversity-devdigest/dev-digest)             │
                     ├─────────────────────────────────────────────────────────────────────┤
                     │ Thin wrappers in .claude/agents/:                                   │
                     │  • implementer-backend-devdigest  → sdd-engineering:implementer     │
                     │                                     (scope = server/, reviewer-core)│
                     │  • implementer-ui-devdigest       → sdd-engineering:implementer     │
                     │                                     (scope = client/)               │
                     │  • architecture-reviewer-devdigest→ architecture-review:            │
                     │                                     architecture-reviewer +         │
                     │                                     grounding + INJECTION_GUARD     │
                     │                                                                     │
                     │ DevDigest-ONLY (never transferred to marketplace):                  │
                     │  • pr-self-review        · breaking-change                          │
                     │  • deprecation-policy    · semver-discipline                        │
                     │  • engineering-insights                                             │
                     │  • test-writer           · doc-writer                               │
                     │  • MCP server            · secrets / cache                          │
                     └─────────────────────────────────────────────────────────────────────┘
```

**Plugin-level dependency graph (Mermaid):**

```mermaid
graph TB
    EPP["engineering-paved-path<br/>v1.0.0<br/>(17 generic skills)"]
    RT["research-tools<br/>v1.0.0<br/>(1 agent: researcher)"]
    AR["architecture-review<br/>v1.0.0<br/>(1 agent: architecture-reviewer)"]
    SDD["sdd-engineering<br/>v1.0.0<br/>(4 agents + 2 skills)"]

    SDD -->|dependsOn ^1.0.0| EPP
    SDD -->|dependsOn ^1.0.0| RT
    SDD -->|dependsOn ^1.0.0| AR

    style SDD fill:#8B5CF6,stroke:#333,color:#fff
    style EPP fill:#1E40AF,stroke:#333,color:#fff
    style RT fill:#1E40AF,stroke:#333,color:#fff
    style AR fill:#1E40AF,stroke:#333,color:#fff
```

**What's inside each plugin + how calls flow between them:**

```mermaid
graph LR
    subgraph SDD["sdd-engineering"]
        direction TB
        SC["agent: spec-creator"]
        IP["agent: implementation-planner"]
        IM["agent: implementer<br/>(backend+UI merged)"]
        PV["agent: plan-verifier"]
        RP["skill: run-plan"]
        WR["skill: workflow-retro"]
    end

    subgraph RT["research-tools"]
        RS["agent: researcher"]
    end

    subgraph AR["architecture-review"]
        ARC["agent: architecture-reviewer<br/>(generic)"]
    end

    subgraph EPP["engineering-paved-path"]
        direction TB
        REACT["react-best-practices<br/>react-code-structure<br/>react-testing-library"]
        NEXT["next-best-practices"]
        FAST["fastify-best-practices<br/>drizzle-orm-patterns<br/>postgresql-table-design<br/>zod"]
        ARCH["onion-architecture<br/>response-schema"]
        TEST["edge-cases · flaky-tests<br/>uncovered-branches · over-mocking"]
        META["typescript-expert<br/>security · mermaid-diagram"]
    end

    SC -.->|research-tools:researcher| RS
    RP -.->|architecture-review:architecture-reviewer| ARC
    RP -.->|plan-verifier| PV
    IM -.->|engineering-paved-path:*| EPP
    IP -.->|engineering-paved-path:*| EPP

    style SDD fill:#8B5CF6,stroke:#333,color:#fff
    style RT fill:#1E40AF,stroke:#333,color:#fff
    style AR fill:#1E40AF,stroke:#333,color:#fff
    style EPP fill:#1E40AF,stroke:#333,color:#fff
```

**Consumer view — DevDigest pulls the pipeline from this marketplace:**

```mermaid
graph TB
    subgraph MP["vpmoon/dev-digest-ai-marketplace"]
        SDD2["sdd-engineering"]
        EPP2["engineering-paved-path"]
        RT2["research-tools"]
        AR2["architecture-review"]
    end

    subgraph DD["neoversity-devdigest/dev-digest"]
        INSTALL["claude plugin install<br/>sdd-engineering@dev-digest-ai-marketplace"]
        subgraph LOCAL[".claude/ — DevDigest-only"]
            PRS["pr-self-review"]
            BC["breaking-change · deprecation-policy<br/>semver-discipline · engineering-insights"]
            TW["test-writer · doc-writer"]
            WRAP["implementer-backend/ui wrappers<br/>architecture-reviewer DevDigest-wrapper"]
        end
    end

    INSTALL -->|resolves + pulls deps| SDD2
    SDD2 --> EPP2
    SDD2 --> RT2
    SDD2 --> AR2

    WRAP -.->|delegates| SDD2
    PRS -.->|namespaced: engineering-paved-path:*| EPP2

    style MP fill:#1E1B4B,color:#fff
    style DD fill:#064E3B,color:#fff
    style SDD2 fill:#8B5CF6,stroke:#333,color:#fff
    style EPP2 fill:#1E40AF,stroke:#333,color:#fff
    style RT2 fill:#1E40AF,stroke:#333,color:#fff
    style AR2 fill:#1E40AF,stroke:#333,color:#fff
```

---

## 3. Transformations applied during extraction

### 3.0 Zero-DevDigest-leakage rule (applies to EVERY file in `plugins/`)

**Hard rule**: once a file lands under `plugins/`, it must read as a generic, public-facing component. The following tokens are banned anywhere in agent bodies, skill bodies, READMEs, and plugin.json descriptions:

| Banned token | Replace with |
|---|---|
| `devdigest`, `DevDigest`, `@devdigest/`, `@devdigest/shared`, `@devdigest/reviewer-core` | generic domain-neutral placeholders (`<your-package>`, `<shared-contracts-package>`) |
| `server/`, `client/`, `reviewer-core/`, `e2e/` as literal paths | `<backend-package>/`, `<frontend-package>/`, or configurable inputs |
| `server/src/{modules,platform,adapters,db,prompts,vendor/shared}/...` | `<module-dir>/...`, `<composition-root>`, `<adapters-dir>`, etc. |
| `docs/specs/`, `docs/plans/`, `INSIGHT.md`, `AGENTS.md`, `TESTING.md`, `engineering-insights-research.md` | configurable `spec_output_dir` / `plan_output_dir` inputs with sensible defaults; documentation references drop to generic "your project's docs" |
| `INJECTION_GUARD`, `grounding`, `groundFindings`, `LocalNoAuthProvider`, `127.0.0.1 binding` | drop entirely — DevDigest-only security invariants |
| `pnpm -C server`, `npm --prefix reviewer-core`, `pnpm -C client` | generic `<package-manager> <workspace>` or configurable commands |
| `/scripts/dev.sh`, `scripts/e2e.sh` | drop |
| Links to `../../AGENTS.md`, `../../engineering-insights-research.md`, DevDigest INSIGHT.md files | drop |

**Grep verification at the end of §9** enforces this: 0 hits for any of these tokens in `plugins/`.

**Scope**: this rule covers BOTH skills AND agents (previous drafts only mentioned skills — fixed per directive).

### 3.1 Skills — strip DevDigest paths

**`onion-architecture/SKILL.md`** (original lines 3, 13, 40, 50–52):

- Remove: `server/src/{modules,adapters,platform}`, `@devdigest/shared`, `reviewer-core/`, `server/src/platform/container.ts`.
- Replace with generic placeholders: `<domain-package>`, `<adapters-package>`, `<platform-package>`, `<shared-contracts-package>`, `<composition-root>`.
- Add a "How to configure for your project" section with a sample mapping table.

**`response-schema/SKILL.md`** (lines 15, 22–24):

- Remove: `server/src/modules/**/routes.ts`, `platform/errors.ts`.
- Replace: `<route-dir>/**/*.ts`, `<error-envelope-module>`.

**`edge-cases`, `flaky-tests`, `uncovered-branches`, `over-mocking`** — in each, drop the DevDigest CRITICAL examples:

- `reviewer-core/src/grounding.ts`, `reviewer-core/src/prompt.ts`, `server/src/platform/local-only.ts`, `server/src/adapters/secrets/`, `server/src/app.ts`, `server/src/platform/sse.ts`, `server/src/modules/repo-intel/pipeline/full.ts`, `server/clones/`.
- Replace the CRITICAL categories with generic ones: `<auth-boundary>`, `<secrets-handling>`, `<input-validation-guard>`.

**`typescript-expert/SKILL.md`** — body is left alone; wherever `.claude/skills/typescript-expert/scripts/...` appears, rewrite to `${CLAUDE_SKILL_DIR}/typescript-expert/scripts/...` (Step 4).

### 3.2 Agents — turn hard-codes into inputs

**`spec-creator`** (lines 149, 185):

- Remove the hard-coded module list (`agents / conventions / polling / ...`).
- Remove the `docs/specs/<module>/` prefix from the output path.
- Add explicit inputs (prompted via AskUserQuestion when missing):
  - `spec_output_dir` (default `docs/specs`)
  - `module_hint` (optional)
- Call to the researcher → `research-tools:researcher`.

**`implementation-planner`** (lines 42, 76, 199–215):

- Drop the DevDigest backend-structure description.
- Parameters:
  - `plan_output_dir` (default `docs/plans`)
  - `spec_input_dir` (default `docs/specs`)
  - `packages` — an array of strings (e.g. `["server", "client"]`); drives the `## <Scope> steps` sections in the plan.
- Skill invocations inside — namespaced (`engineering-paved-path:...`).

**`implementer`** (backend + UI merge):

- Parameters:
  - `scope` — array of writable globs (DevDigest-backend passes `["server/**", "reviewer-core/**", "server/src/vendor/shared/**"]`; DevDigest-UI passes `["client/**"]`).
  - `plan_path` (required).
  - `shared_contracts_path` (optional).
- The body reads `## <ScopeName> steps` or a single `## Implementation steps` section.
- Skill invocations — namespaced.
- DevDigest-local thin wrappers (`implementer-backend-devdigest.md` / `implementer-ui-devdigest.md`) call `sdd-engineering:implementer` with the right scope.

**`plan-verifier`** — body is untouched (no hard-codes to begin with).

**`architecture-reviewer`** (for `architecture-review`):

- Drop the DevDigest-only checks (§1.3).
- Keep the generic checks.
- `composition_root` parameter — optional; if provided, the agent verifies its existence.

### 3.3 Namespace rewrite

In every ported agent/skill, cross-plugin invocations become namespaced:

| Old | New |
|---|---|
| `Skill(skill: "react-best-practices")` | `Skill(skill: "engineering-paved-path:react-best-practices")` |
| `Skill(skill: "onion-architecture")` | `Skill(skill: "engineering-paved-path:onion-architecture")` |
| `Skill(skill: "sdd-run")` / `impl` | `Skill(skill: "sdd-engineering:run-plan")` |
| `Skill(skill: "workflow-retrospective")` | `Skill(skill: "sdd-engineering:workflow-retro")` |
| `Agent(subagent_type: "researcher")` | `Agent(subagent_type: "research-tools:researcher")` |
| `Agent(subagent_type: "architecture-reviewer")` | `Agent(subagent_type: "architecture-review:architecture-reviewer")` |

Grep rule: `grep -rnE "Skill\(skill: \"(react-|next-|fastify-|...)\""` in every file — every hit gets namespaced.

### 3.4 Supporting scripts

Every `.claude/skills/<name>/scripts/...` reference → `${CLAUDE_SKILL_DIR}/<name>/scripts/...`.

---

## 4. File layout in this marketplace

Matches `docs/PLUGIN-GUIDELINES.md` (manifest lives inside `.claude-plugin/`, `SKILL.md` in uppercase, a dedicated `LICENSE` per plugin):

```
dev-digest-ai-marketplace/
├── .claude-plugin/
│   ├── marketplace.json       # already present — we add 4 plugin entries
│   └── SPEC.md                # this file
├── plugins/
│   ├── engineering-paved-path/
│   │   ├── .claude-plugin/
│   │   │   └── plugin.json
│   │   ├── README.md
│   │   ├── CHANGELOG.md
│   │   ├── LICENSE
│   │   └── skills/
│   │       ├── react-best-practices/SKILL.md
│   │       ├── react-code-structure/SKILL.md
│   │       ├── react-testing-library/SKILL.md
│   │       ├── next-best-practices/SKILL.md
│   │       ├── fastify-best-practices/SKILL.md
│   │       ├── drizzle-orm-patterns/SKILL.md
│   │       ├── postgresql-table-design/SKILL.md
│   │       ├── zod/SKILL.md
│   │       ├── typescript-expert/
│   │       │   ├── SKILL.md
│   │       │   └── scripts/ts_diagnostic.py
│   │       ├── mermaid-diagram/SKILL.md
│   │       ├── onion-architecture/SKILL.md
│   │       ├── response-schema/SKILL.md
│   │       ├── edge-cases/SKILL.md
│   │       ├── flaky-tests/SKILL.md
│   │       ├── uncovered-branches/SKILL.md
│   │       ├── over-mocking/SKILL.md
│   │       └── security/SKILL.md
│   ├── research-tools/
│   │   ├── .claude-plugin/plugin.json
│   │   ├── README.md
│   │   ├── CHANGELOG.md
│   │   ├── LICENSE
│   │   └── agents/researcher.md
│   ├── architecture-review/
│   │   ├── .claude-plugin/plugin.json
│   │   ├── README.md
│   │   ├── CHANGELOG.md
│   │   ├── LICENSE
│   │   └── agents/architecture-reviewer.md
│   └── sdd-engineering/
│       ├── .claude-plugin/plugin.json      # declares 3 dependencies
│       ├── README.md                       # end-to-end flow, install, usage
│       ├── CHANGELOG.md
│       ├── LICENSE
│       ├── agents/
│       │   ├── spec-creator.md
│       │   ├── implementation-planner.md
│       │   ├── implementer.md
│       │   └── plan-verifier.md
│       ├── skills/
│       │   ├── run-plan/SKILL.md
│       │   └── workflow-retro/SKILL.md
│       └── docs/
│           └── evals/README.md
```

**Note**: `docs/PLUGIN-GUIDELINES.md` only documents `skills/`. `agents/` is a separate Claude Code plugin feature; we assume the marketplace linter accepts it. If `claude plugin validate --strict` rejects `agents/`, we'll open a follow-up PR to extend the guidelines.

---

## 5. Manifest format

### 5.1 `.claude-plugin/marketplace.json` — add 4 entries

Current file:
```json
{"name":"dev-digest-ai-marketplace","owner":{"name":"vpmoon"},"description":"...","homepage":"...","plugins":[]}
```

Only `plugins: []` changes:

```json
"plugins": [
  { "name": "engineering-paved-path", "source": "./plugins/engineering-paved-path",
    "description": "React, Next.js, Fastify, architecture, testing and security skills." },
  { "name": "research-tools",        "source": "./plugins/research-tools",
    "description": "Read-only researcher agent for code and docs lookup." },
  { "name": "architecture-review",   "source": "./plugins/architecture-review",
    "description": "Generalized architecture-reviewer agent (onion, ports/adapters, composition-root)." },
  { "name": "sdd-engineering",       "source": "./plugins/sdd-engineering",
    "description": "Spec Driven Development pipeline — spec-creator, implementation-planner, implementer, plan-verifier + run-plan + workflow-retro." }
]
```

### 5.2 `plugin.json` — example for `sdd-engineering`

Per `docs/PLUGIN-GUIDELINES.md` §Manifest:

```json
{
  "name": "sdd-engineering",
  "displayName": "SDD Engineering",
  "version": "1.0.0",
  "description": "Spec Driven Development pipeline for Claude Code.",
  "author": { "name": "vpmoon", "url": "https://github.com/vpmoon" },
  "repository": "https://github.com/vpmoon/dev-digest-ai-marketplace",
  "license": "MIT",
  "keywords": ["sdd", "spec-driven-development", "planning", "verification"],
  "skills": ["./skills/"],
  "agents": ["./agents/"],
  "dependencies": [
    "engineering-paved-path@dev-digest-ai-marketplace",
    "research-tools@dev-digest-ai-marketplace",
    "architecture-review@dev-digest-ai-marketplace"
  ]
}
```

`architecture-review/plugin.json` declares a single dependency:

```json
"dependencies": [
  "engineering-paved-path@dev-digest-ai-marketplace"
]
```

`engineering-paved-path/plugin.json` and `research-tools/plugin.json` are leaves — no `dependencies` field.

---

## 6. Release / versioning

Per `docs/RELEASES.md`:

- SemVer.
- `CHANGELOG.md` with sections `Added / Changed / Deprecated / Removed / Fixed / Security`.
- Tag `<plugin-name>--v<version>` (double dash). Example: `sdd-engineering--v1.0.0`.
- All plugins start at `1.0.0`.

Bump rules for these plugins:

- `PATCH` — body edits to a skill/agent that don't change the invocation shape.
- `MINOR` — a new skill / agent / a new input with a default.
- `MAJOR` — a breaking change to the public contract (rename a skill/agent, change the input shape, remove something).

`sdd-engineering` pins its dependencies at `^1.0.0`. A MAJOR bump in a dependency → deliberate MAJOR bump of `sdd-engineering` + an update of the `dependencies[]` strings.

A commit + a tag in this repo pins the marketplace state (Step-5 slide).

---

## 7. READMEs — one per plugin

Every plugin ships its own README that the user sees in the marketplace. Shared structure:

1. **Title + one-line tagline**
2. **What this plugin gives you** — bullet list of agents/skills with 1-line descriptions
3. **Install** — `claude plugin install <name>@dev-digest-ai-marketplace` + any transitive dependencies
4. **Quick start** — the smallest possible example that proves value
5. **Capabilities** — what each agent/skill does + input/output
6. **Configuration** — inputs, defaults, how to point the plugin at your project
7. **How it fits with other plugins** — if applicable, which plugins it extends or complements
8. **Attribution** — upstream sources for any skill that originated elsewhere (links from `skills-lock.json`):
   - `drizzle-orm-patterns` → `giuseppe-trisciuoglio/developer-kit`
   - `fastify-best-practices` → `mcollina/skills`
   - `next-best-practices` → `vercel-labs/next-skills`
   - `postgresql-table-design` → `wshobson/agents`
   - `typescript-expert` → `sickn33/antigravity-awesome-skills`
   - `zod` → `pproenca/dot-skills`
9. **License** — MIT
10. **Changelog** — pointer to `CHANGELOG.md`

Per-plugin highlights:

**`engineering-paved-path/README.md`** — showcases the 17 skills grouped by category (React / Next / Fastify / DB / Validation / Architecture / Testing / Meta). Includes a "when to invoke each" cheat-sheet.

**`research-tools/README.md`** — minimal; one agent, read-only. Shows an example of invoking `researcher` for codebase questions and web lookups.

**`architecture-review/README.md`** — explains the "evidence-grounded, generic" review model. Documents the optional `composition_root` parameter. States the dependency on `engineering-paved-path` and why (agent calls `onion-architecture` / `response-schema` skills).

**`sdd-engineering/README.md`** — the flagship. Includes the full flow diagram (adapted from the DevDigest `.claude/agents/README.md` lines 7–51, DevDigest-specific labels removed), covers all 4 agents, both skills, mapping table for inputs (output dirs, packages, scope globs), and a worked example end-to-end.

### 7.1 `sdd-engineering/README.md` — detailed structure

A short README that users see in the marketplace:

1. **What is this?** — one-liner: "Spec Driven Development pipeline for Claude Code".
2. **Install** — `claude plugin install sdd-engineering@dev-digest-ai-marketplace`.
3. **Dependencies** — a table listing the 3 plugins it pulls in.
4. **The flow** — ASCII diagram (adapted from DevDigest `.claude/agents/README.md` lines 7–51 for the merged `implementer`).
5. **Agents** — 4 agents with their input/output.
6. **Skills** — `run-plan`, `workflow-retro` with invocation examples.
7. **Configure for your project** — mapping table for inputs (output dirs, packages, scope globs).
8. **Evals** — pointer to `docs/evals/`.
9. **Changelog** — link to `CHANGELOG.md`.

---

## 8. Files to touch

### In `dev-digest-ai-marketplace/` (this repo)

| Create |
|---|
| `plugins/engineering-paved-path/.claude-plugin/plugin.json` |
| `plugins/engineering-paved-path/{README.md, CHANGELOG.md, LICENSE}` |
| `plugins/engineering-paved-path/skills/**` (17 SKILL.md files, transformed per §3.1) |
| `plugins/research-tools/.claude-plugin/plugin.json` |
| `plugins/research-tools/{README.md, CHANGELOG.md, LICENSE}` |
| `plugins/research-tools/agents/researcher.md` |
| `plugins/architecture-review/.claude-plugin/plugin.json` |
| `plugins/architecture-review/{README.md, CHANGELOG.md, LICENSE}` |
| `plugins/architecture-review/agents/architecture-reviewer.md` (generalized, §3.2) |
| `plugins/sdd-engineering/.claude-plugin/plugin.json` (with 3 dependencies) |
| `plugins/sdd-engineering/{README.md, CHANGELOG.md, LICENSE}` |
| `plugins/sdd-engineering/agents/{spec-creator,implementation-planner,implementer,plan-verifier}.md` |
| `plugins/sdd-engineering/skills/{run-plan,workflow-retro}/SKILL.md` |
| `plugins/sdd-engineering/docs/evals/README.md` |
| **Edit** |
| `.claude-plugin/marketplace.json` — add 4 entries to `plugins[]` |
| `CHANGELOG.md` (root) — section announcing the first marketplace release with 4 plugins |

### In `dev-digest/` (DevDigest, consumer side)

| Edit |
|---|
| `.claude/skills/pr-self-review/skill.md` — namespace the generic-skill calls (`engineering-paved-path:...`). |
| `.claude/agents/implementer-backend.md`, `.claude/agents/implementer-ui.md` — turn into thin wrappers that delegate to `sdd-engineering:implementer` with the right `scope`. |
| `.claude/agents/architecture-reviewer.md` — keep as a DevDigest wrapper that adds INJECTION_GUARD + grounding checks on top of `architecture-review:architecture-reviewer`. |
| **Add** |
| Install the marketplace: `claude plugin marketplace add vpmoon/dev-digest-ai-marketplace`. |
| Install the 4 plugins: `claude plugin install sdd-engineering@dev-digest-ai-marketplace` (the other three come in as dependencies). |
| **Leave alone** |
| `.claude/skills/{pr-self-review (body), breaking-change, deprecation-policy, semver-discipline, engineering-insights}` — DevDigest-only policy. |
| `.claude/agents/{test-writer, doc-writer}` — DevDigest-local. |

---

## 9. Verification

1. **Valid JSON**: `jq . .claude-plugin/marketplace.json` and `jq . plugins/*/.claude-plugin/plugin.json` all parse; `dependencies[]` in `sdd-engineering` reference valid `"<name>@dev-digest-ai-marketplace"` strings.
2. **No DevDigest leakage**: `grep -rE "devdigest|@devdigest|reviewer-core/|server/src/(modules|platform|adapters|vendor)" plugins/` → 0 matches (aside from README "e.g." examples).
3. **Namespace coverage**: `grep -rnE 'Skill\(skill: "[a-z-]+"\)|Agent\(subagent_type: "[a-z-]+"\)' plugins/sdd-engineering/` → every cross-plugin call carries a namespace prefix.
4. **No `.claude/skills/` in bodies**: `grep -rn '.claude/skills/' plugins/` → 0 matches; every script path goes through `${CLAUDE_SKILL_DIR}`.
5. **Marketplace linter**: `npm run lint && for d in plugins/*; do claude plugin validate "$d" --strict; done` — all pass.
6. **End-to-end smoke** in DevDigest: `claude plugin marketplace add vpmoon/dev-digest-ai-marketplace` → `install sdd-engineering@dev-digest-ai-marketplace` → invoke `sdd-engineering:spec-creator` on a small feature request → confirm that `research-tools:researcher`, `architecture-review:architecture-reviewer`, and `engineering-paved-path:<skill>` are callable by namespace without "skill not found".
7. **Tag release**: after merge to `main`, `git tag engineering-paved-path--v1.0.0 && git tag research-tools--v1.0.0 && git tag architecture-review--v1.0.0 && git tag sdd-engineering--v1.0.0 && git push --tags`.

---

## 10. Open questions / gaps

- Attribution links for some of the skills (from `dev-digest/skills-lock.json`): `drizzle-orm-patterns` → `giuseppe-trisciuoglio/developer-kit`, `fastify-best-practices` → `mcollina/skills`, `next-best-practices` → `vercel-labs/next-skills`, `postgresql-table-design` → `wshobson/agents`, `typescript-expert` → `sickn33/antigravity-awesome-skills`, `zod` → `pproenca/dot-skills`. Add them as an `attribution` field in `plugin.json` or an "Attribution" section in the README (the user mentioned they'd provide more links).
- `agents/` in `plugin.json` — `PLUGIN-GUIDELINES.md` doesn't describe it explicitly; if `claude plugin validate --strict` fails on it, open a follow-up PR to extend the guidelines.
- Evals: for now just markdown stubs in `docs/evals/`. Decision whether to ship a test harness (eval runner) deferred to after the first-release review.
- Publication: `vpmoon/dev-digest-ai-marketplace` — public repo (already set up); after the first commit, confirm that `claude plugin marketplace add vpmoon/dev-digest-ai-marketplace` resolves from DevDigest.

---

## 11. Execution order (preview — not executing, plan mode is active)

1. Create the folder skeleton under `plugins/`.
2. Write 4 `plugin.json` files with the correct fields and dependencies.
3. Move the generic skills → `plugins/engineering-paved-path/skills/**/SKILL.md`, applying §3.1 transformations.
4. Move the 2 generic agents (`researcher`, generalized `architecture-reviewer`) → `plugins/{research-tools,architecture-review}/agents/*.md`.
5. Move the 4 SDD agents + 2 skills to `plugins/sdd-engineering/`, applying §3.2 and §3.3.
6. Add `README.md`, `CHANGELOG.md`, `LICENSE` to each plugin.
7. Update `.claude-plugin/marketplace.json` — add 4 entries.
8. Run the §9 verification.
9. In the DevDigest repo (separate commit): namespace the wrappers in `.claude/` and add install commands.
10. Commit + tag `<plugin>--v1.0.0` for all four plugins.
