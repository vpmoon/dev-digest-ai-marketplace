# Changelog

All notable changes to `engineering-paved-path` are documented here.
This project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html)
and the [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) format.

## [1.1.0] - 2026-12-27

### Added

- New skill `commit-message-conventions` — Conventional Commits 1.0 reference + anti-pattern checker. Catches past-tense subjects, over-length subject lines, missing body separators, breaking-change signalling mistakes.
- New keyword `conventional-commits` in `plugin.json`.

## [1.0.0] - 2026-12-27

### Added

- Initial release with 17 skills grouped by concern.
- **React** — `react-best-practices`, `react-code-structure`, `react-testing-library`.
- **Next.js** — `next-best-practices`.
- **Fastify + DB + Validation** — `fastify-best-practices`, `drizzle-orm-patterns`, `postgresql-table-design`, `zod`.
- **Architecture** — `onion-architecture`, `response-schema`.
- **Testing pre-PR gates** — `edge-cases`, `flaky-tests`, `uncovered-branches`, `over-mocking`.
- **Meta** — `typescript-expert` (with `scripts/ts_diagnostic.py`), `security`, `mermaid-diagram`.
- Placeholder-based configuration (no hard-coded project paths) in every architecture and testing skill.
- Attribution to upstream sources for `drizzle-orm-patterns`, `fastify-best-practices`, `next-best-practices`, `postgresql-table-design`, `typescript-expert`, `zod`.
