---
name: commit-message-conventions
description: "Writes git commit messages that follow the Conventional Commits 1.0 spec — type, optional scope, breaking-change marker, imperative subject line ≤ 72 chars, blank line, body wrapped at 72, footer for issue refs. Catches the common anti-patterns: subject in past tense, 'fix stuff' / 'wip' messages, subject > 72 chars, body not separated from subject, BREAKING CHANGE in the subject instead of footer. Trigger terms: commit message, conventional commits, feat / fix / chore, git commit, before commit, imperative mood, semver signal."
metadata:
  tags: git, conventional-commits, commit-message, semver, workflow
---

# Commit Message Conventions

A short reference + check for writing [Conventional Commits 1.0](https://www.conventionalcommits.org/en/v1.0.0/) messages that downstream tooling (changelogs, semver bumps, release notes) can parse.

## When to use

Load this skill before:
- Running `git commit -m "..."`.
- Drafting a PR title that will be squash-merged into a single commit.
- Reviewing a commit log that looks inconsistent.

Skip for: amend-commits that only rewrite history, tag-only operations, pure merge commits.

## Core shape

```
<type>(<optional scope>)!: <imperative subject ≤ 72 chars>

<body — wrap at 72 chars, explain *why*, not *what*>

<footer — "Refs: #123" / "Closes: #456" / "BREAKING CHANGE: ...">
```

Rules in one line: lowercase `type`, optional kebab-case `scope` in parentheses, `!` before the colon for breaking changes, imperative subject, blank line before body, blank line before footer.

## Allowed types

| Type | Meaning | SemVer signal |
|---|---|---|
| `feat` | A new feature (user-facing) | MINOR |
| `fix` | A bug fix | PATCH |
| `docs` | Docs-only change (README, comments, JSDoc) | none |
| `style` | Formatting / whitespace / punctuation (no logic change) | none |
| `refactor` | Internal change, no feature and no bug fix | none |
| `perf` | Performance improvement, no behaviour change | PATCH |
| `test` | Add or improve tests | none |
| `build` | Build / tooling / dependency changes | none |
| `ci` | CI pipeline changes | none |
| `chore` | Routine maintenance (release, lockfile bump) | none |
| `revert` | Reverts a previous commit | varies |

Any commit with `!` after the type or a `BREAKING CHANGE:` footer is a **MAJOR**, regardless of type.

## Checks

For each candidate commit message, verify:

1. **Type is in the allowed list.** `feature` / `bugfix` / `added` → reject.
2. **Scope (if present) is kebab-case and one word.** `(user-auth)` yes; `(user auth)` no.
3. **Subject is imperative mood.** "add X" yes; "added X" / "adds X" no.
4. **Subject starts lowercase** (unless it's a proper noun like `OAuth`).
5. **Subject has no trailing period.**
6. **Subject ≤ 72 characters.** If close to the limit, warn.
7. **If there's a body, it is separated from the subject by exactly one blank line.**
8. **Body lines wrap at 72 characters** (allow a longer line for URLs or code).
9. **Breaking changes are signalled either by `!:` in the header OR a `BREAKING CHANGE:` footer** — not both, not in the body prose.
10. **Issue refs live in the footer**, not the subject. `Refs: #123`, `Closes: #456`.

## Anti-patterns → fix

| Anti-pattern | Fix |
|---|---|
| `fix stuff` / `wip` / `updates` | Replace with a specific `type(scope): imperative subject`. |
| `Added user authentication` | → `feat(auth): add user authentication` |
| `fix: fixed the bug` | → `fix: handle expired tokens in /me` |
| `feat: Add user authentication.` (capital + period) | → `feat(auth): add user authentication` |
| `BREAKING: rename user.id to user.uuid` in subject | → `feat!: rename user.id to user.uuid` + `BREAKING CHANGE: ...` footer |
| 90-char subject, no body | Move the detail to the body; shorten the subject to the gist. |
| Subject + body with no blank line | Insert the blank line — the spec and every parser require it. |

## Suggested fix format

When improving a draft, return the corrected message as a fenced block, then explain the single most important change in one sentence. Example:

```
feat(billing): add usage-based pricing for invoices

Previously invoices used a flat monthly fee. Switch to per-request
billing with a monthly minimum. Update the Zod schema and the
settings UI together so nothing dangles.

Refs: #1428
```

> Moved from past-tense to imperative subject and added a body that explains *why* instead of restating the diff.

## Non-goals

- **Not a commit runner.** Does not call `git commit` for the caller.
- **Not a squash-merge enforcer.** PR squash-merge policy belongs to repo settings, not this skill.
- **Not a Russian / Ukrainian / non-English linter.** The skill assumes English messages — natural-language-specific rules are out of scope.
