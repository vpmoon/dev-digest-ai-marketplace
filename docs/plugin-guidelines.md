# Plugin Guidelines

## Folder structure

Every plugin lives under `plugins/<plugin-name>/` and must follow this layout:

```
plugins/my-plugin/
├── .claude-plugin/
│   └── plugin.json          # manifest — only file allowed here
├── skills/
│   └── my-skill/
│       └── SKILL.md
├── README.md                # required
├── CHANGELOG.md             # required, version must match plugin.json
└── LICENSE
```

Rules:
- Folder name must be **kebab-case** and match `plugin.json` → `name`
- Only `plugin.json` goes inside `.claude-plugin/` — no other files
- All component paths must start with `./` and cannot escape the plugin root (no `..`)

## Manifest (plugin.json)

Required fields:

```json
{
  "name": "my-plugin",
  "version": "1.0.0",
  "description": "One-line description of what the plugin does.",
  "license": "MIT"
}
```

Recommended fields for publishing:

```json
{
  "name": "my-plugin",
  "displayName": "My Plugin",
  "version": "1.0.0",
  "description": "One-line description.",
  "author": {
    "name": "Your Name",
    "url": "https://github.com/your-handle"
  },
  "repository": "https://github.com/vpmoon/dev-digest-ai-marketplace",
  "license": "MIT",
  "keywords": ["keyword-one", "keyword-two"],
  "skills": ["./skills/"]
}
```

Field rules:
- `name` — kebab-case, lowercase, no reserved prefixes (`claude-`, `anthropic-`)
- `version` — semver only (see [releases.md](./releases.md))
- `keywords` — describe what the plugin **does**, not what it **is** (`"code-review"` over `"plugin"`)
- `license` — SPDX identifier (`MIT`, `Apache-2.0`, etc.)

## Skills

Each skill is a Markdown file at `skills/<skill-name>/SKILL.md`.

A skill file must contain:
- A heading with the skill name
- A short description of what it does
- Usage example
- Expected output format

## Dependencies

Plugins in this marketplace must be **self-contained**. External dependencies are subject to these rules:

| Type | Allowed | Notes |
|------|---------|-------|
| Other marketplace plugins | Yes | Declare in `plugin.json` → `dependencies` |
| npm packages (via MCP server) | Yes | Pin exact version; justify in README |
| External APIs | Yes | Document required env vars in README; never hardcode keys |
| Binary executables (`bin/`) | Restricted | Not supported on claude.ai — document platform limitations |

Dependency declaration example:

```json
{
  "dependencies": ["other-plugin@dev-digest-ai-marketplace"]
}
```

## Validation

Before opening a pull request, run both checks locally:

```bash
# Structural linter
npm run lint

# Claude plugin validation
claude plugin validate ./plugins/my-plugin --strict
```
