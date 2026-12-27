# Changelog

All notable changes to `sdd-engineering` are documented here.
This project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html)
and the [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) format.

## [1.0.0] - 2026-12-27

### Added

- Initial release.
- Agents: `spec-creator`, `implementation-planner`, `implementer` (merged backend + UI), `plan-verifier`.
- Skills: `run-plan` (implementation orchestrator with fix loop), `workflow-retro` (post-run retrospective).
- Configurable inputs: `spec_output_dir`, `plan_output_dir`, `spec_input_dir`, `packages`, `scope`, `shared_contracts_path`.
- Dependencies: `engineering-paved-path@^1.0.0`, `research-tools@^1.0.0`, `architecture-review@^1.0.0`.
- Eval stubs under `docs/evals/`.
