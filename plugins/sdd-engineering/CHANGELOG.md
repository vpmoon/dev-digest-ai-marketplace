# Changelog

All notable changes to `sdd-engineering` are documented here.
This project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html)
and the [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) format.

## [1.1.0] - 2026-12-27

### Added

- `spec-creator`: hard constraint *No mandatory requirement without an AC* — every Goal and every User story must be traced to at least one acceptance criterion; Step 7 self-check fails otherwise.
- `spec-creator`: hard constraint *Every untrusted input is adversarially covered* — each entry in `## Untrusted inputs` must be referenced by at least one AC using an `IF … THEN` EARS pattern defining the response to malformed, oversized, or hostile variants.
- Eval `docs/evals/05-mandatory-coverage/eval.md` exercising both new rules, including a negative variant that must trigger a self-check failure.

## [1.0.0] - 2026-12-27

### Added

- Initial release.
- Agents: `spec-creator`, `implementation-planner`, `implementer` (merged backend + UI), `plan-verifier`.
- Skills: `run-plan` (implementation orchestrator with fix loop), `workflow-retro` (post-run retrospective).
- Configurable inputs: `spec_output_dir`, `plan_output_dir`, `spec_input_dir`, `packages`, `scope`, `shared_contracts_path`.
- Dependencies: `engineering-paved-path@^1.0.0`, `research-tools@^1.0.0`, `architecture-review@^1.0.0`.
- Eval stubs under `docs/evals/`.
