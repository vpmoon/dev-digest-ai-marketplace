# Changelog

All notable changes to `architecture-review` are documented here.
This project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html)
and the [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) format.

## [1.0.0] - 2026-12-27

### Added

- Initial release.
- Agent `architecture-reviewer` — read-only architectural audit against the dependency rule (onion), ports/adapters split, composition-root discipline, response-schema discipline, module cohesion.
- Severity classification pinned to skill rules (CRITICAL / MAJOR / MINOR / INFO) — no vibe-grading.
- Mandatory `file:line` evidence on every finding (no proof → dropped).
- Optional `composition_root`, `shared_contracts_path`, and `packages` parameters.
- Dependency on `engineering-paved-path@dev-digest-ai-marketplace` for the rule skills.
