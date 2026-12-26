# Contributing

## Adding a plugin

1. Create a directory under `plugins/your-plugin-name/` (kebab-case only)
2. Add `.claude-plugin/plugin.json` with required fields:
   - `name` — kebab-case, must match folder name
   - `version` — semver (e.g. `1.0.0`)
   - `description`
   - `license` — SPDX identifier (e.g. `MIT`)
3. Add at least one skill in `skills/<skill-name>/SKILL.md`
4. Add `README.md` at plugin root
5. Add `CHANGELOG.md` — version must match `plugin.json`
6. Register the plugin in `.claude-plugin/marketplace.json`

## Validation

```bash
# Structural linter
npm run lint

# Claude plugin validation
claude plugin validate ./plugins/your-plugin-name --strict
```

Both checks run automatically in CI on every pull request.

## Pull request checklist

- [ ] Folder name is kebab-case
- [ ] `plugin.json` has all required fields
- [ ] `README.md` exists in the plugin root
- [ ] `CHANGELOG.md` version matches `plugin.json`
- [ ] Plugin is registered in `marketplace.json`
- [ ] `npm run lint` passes locally
