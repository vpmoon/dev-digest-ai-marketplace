# Changelog

All notable changes to `research-tools` are documented here.
This project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html)
and the [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) format.

## [1.0.0] - 2026-12-27

### Added

- Initial release.
- Agent `researcher` — read-only research across the project and the public web.
- Structured report format with cited evidence (`file:line` or full URL).
- Bounded search fan-out (~10 Grep/Glob, ~10 Read, 3 WebSearch, 5 WebFetch per question).
- Single-round `AskUserQuestion` clarification before searching when the request is ambiguous.
- Bash tool restricted to a read-only allowlist.
