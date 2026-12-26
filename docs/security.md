# Security Policy

## Permissions

Plugins must declare only the permissions they actually need. Requesting broad permissions without justification will block review.

| Permission | Usage | Requirement |
|------------|-------|-------------|
| File read | Reading project files in skills | Allowed — document scope in README |
| File write | Modifying project files | Allowed — must warn user before writing |
| Network access (via MCP) | Calling external APIs | Must document all endpoints in README |
| Shell execution | Running commands | Restricted — requires explicit justification |
| Environment variables | Reading config/keys | Allowed — see Secrets section below |

## Secrets and credentials

**Never hardcode credentials, tokens, or API keys in any plugin file.**

Required practice for plugins that need secrets:

1. Document required environment variables in `README.md`:
   ```
   ## Environment variables
   - `MY_API_KEY` — API key for the XYZ service
   ```

2. Access them via `process.env` or Claude Code's `userConfig` mechanism in `plugin.json`:
   ```json
   {
     "userConfig": {
       "api_key": {
         "type": "string",
         "title": "API Key",
         "description": "Your API key for XYZ",
         "sensitive": true
       }
     }
   }
   ```

3. Never log or expose secret values in skill output.

Violations (hardcoded secrets, keys committed to git) will result in immediate removal of the plugin from the marketplace.

## Scripts verification

All code in `scripts/` runs locally and in CI. The following rules apply:

- Scripts must only read the filesystem — no network calls, no shell execution via `child_process`
- No `eval()` or dynamic code execution
- Dependencies in `scripts/package.json` must be pinned to exact versions (`"typescript": "5.4.5"`, not `"^5.0.0"`)
- Any change to `scripts/` requires a separate review and must be explained in the PR description

To verify scripts locally before pushing:

```bash
cd scripts && npm ci   # installs exact pinned versions
npm run lint           # runs the linter against the repo root
```

## Reporting a vulnerability

If you discover a security issue in a plugin or in the marketplace infrastructure, do **not** open a public issue.

Report it privately by emailing the maintainer or opening a [GitHub Security Advisory](https://github.com/vpmoon/dev-digest-ai-marketplace/security/advisories/new).

Include:
- Description of the issue
- Steps to reproduce
- Affected plugin name and version

We aim to respond within 72 hours.
