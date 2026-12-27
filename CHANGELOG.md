# Changelog

All notable changes to this project will be documented in this file.

## [Unreleased]

## [0.2.0] - 2026-12-27

### Added
- Four published plugins:
  - `engineering-paved-path@1.0.0` — 17 generic skills (React / Next.js / Fastify / Drizzle / Postgres / Zod / testing / security / meta).
  - `research-tools@1.0.0` — read-only `researcher` agent.
  - `architecture-review@1.0.0` — generalized `architecture-reviewer` agent (depends on `engineering-paved-path`).
  - `sdd-engineering@1.0.0` — `spec-creator`, `implementation-planner`, `implementer`, `plan-verifier` agents + `run-plan` and `workflow-retro` skills (depends on all three above).
- Search-index generator (`scripts/src/build-index.ts`) walks `plugins/` and emits `site/public/search-index.json`.
- Site build wires `prebuild` → `npm run build:index` so the index regenerates on every build.
- Dedicated **Build site & index** GitHub Actions workflow (`.github/workflows/build.yml`) — separate check on every PR, independent from `validate.yml` (plugin harness) and `lint.yml` (structural linter).
- Site pages workflow (`.github/workflows/pages.yml`) now triggers on `plugins/**`, `.claude-plugin/**`, and `scripts/**` in addition to `site/**`.
- All UI strings extracted to `site/src/i18n/en.ts` — no hardcoded English literals left in components or pages.

## [0.1.0] - 2026-12-26

### Added
- Initial marketplace structure
- Structural linter (`scripts/`)
- GitHub Actions CI workflows
