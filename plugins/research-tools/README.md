# research-tools

A single read-only `researcher` agent for Claude Code. Use it whenever you need grounded, cited answers from the codebase or the public web — without side-effects.

## What you get

- **Agent `researcher`** — read-only. Finds information in the project and on the public web. Produces a structured Markdown report with file:line citations for project claims and full URLs for web claims.

## Install

```bash
claude plugin marketplace add vpmoon/dev-digest-ai-marketplace
claude plugin install research-tools@dev-digest-ai-marketplace
```

No transitive dependencies — this plugin is a leaf.

## Quick start

Invoke the researcher as a sub-agent:

```
Use the researcher agent to find where rate-limiting is configured in this repo.
```

Or in your own agent:

```md
Delegate the lookup to `research-tools:researcher` with a specific question.
```

## When to use it

- You need an answer grounded in the codebase before planning an edit.
- You need an answer from upstream docs / specs / RFCs without reading twenty tabs.
- You want a hard "not found" result backed by evidence of where the agent looked.

## When NOT to use it

- You already know the file and just want to open it (use `Read` directly).
- You want to change code (this agent refuses writes).
- You want a chain of agents to rewrite the repo (this agent cannot spawn others).

## Capabilities

| Aspect | Value |
|---|---|
| Tools | `Read`, `Grep`, `Glob`, `WebFetch`, `WebSearch`, `Bash` (read-only allowlist), `AskUserQuestion` |
| Writes | Never |
| Spawns sub-agents | Never |
| Search budget | ~10 Grep/Glob + ~10 Read calls per project pass; 3 WebSearch + 5 WebFetch per web pass |
| Clarification | Single-round `AskUserQuestion` if the request is ambiguous |

### Report shape

The agent always returns Markdown with these sections, in order:

1. `## Question` — one-sentence restatement.
2. `## Scope searched` — folders / globs / URLs it looked at.
3. `## Findings` — one `###` per distinct claim, each with `Evidence:` (file:line or URL) + `Detail:`.
4. `## Gaps / not found` — what was looked for but not located.
5. `## Confidence` — High / Medium / Low with a reason.
6. `## Suggested next step (optional)`.

### Bash allowlist

The agent will only run `git log`, `git blame`, `git diff`, `git show`, `git status` (read-only forms), `git branch`, `git tag`, `git ls-files`, `ls`, `pwd`, `wc`, `file`, `stat`, `du -sh`, `cat`/`head`/`tail` (last resort). It refuses any mutating command or package-manager invocation.

## How it fits with other plugins

- Called by `sdd-engineering:spec-creator` during spec research.
- Safe to call from any custom agent — it will not leak writes back into the project.

## License

MIT — see [LICENSE](./LICENSE).

## Changelog

See [CHANGELOG.md](./CHANGELOG.md).
