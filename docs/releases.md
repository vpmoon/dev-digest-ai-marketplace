# Releases

## Versioning

This marketplace uses [Semantic Versioning](https://semver.org) (`MAJOR.MINOR.PATCH`):

| Bump | When |
|------|------|
| `PATCH` | Bug fix, typo, non-breaking skill update |
| `MINOR` | New skill or feature, backwards-compatible |
| `MAJOR` | Breaking change to skill interface or manifest |

Version must be set in `plugin.json` → `version` and must appear as `## [x.y.z]` in `CHANGELOG.md`.

## CHANGELOG format

```markdown
## [1.2.0] - 2026-12-26

### Added
- New skill `summarize-thread`

### Fixed
- Incorrect output format in `curate-digest`

### Changed
- Renamed parameter `--input` to `--source`
```

Allowed sections: `Added`, `Changed`, `Deprecated`, `Removed`, `Fixed`, `Security`.

## Tagging a release

After merging to `main`, tag the release:

```bash
# Option 1 — Claude Code CLI
claude plugin tag --push

# Option 2 — git manually
git tag my-plugin--v1.2.0
git push origin my-plugin--v1.2.0
```

Tag format: `<plugin-name>--v<version>` (double dash).

## Updating a plugin

1. Make changes in `plugins/<plugin-name>/`
2. Bump `version` in `plugin.json`
3. Add a new entry in `CHANGELOG.md`
4. Run `npm run lint` and `claude plugin validate ./plugins/<plugin-name> --strict`
5. Open a pull request — CI validates both on every PR

Users update installed plugins with:

```bash
claude plugin update my-plugin@dev-digest-ai-marketplace
```

## Rollback

To roll back to a previous version, users can pin a tag:

```bash
claude plugin install my-plugin@dev-digest-ai-marketplace --version 1.1.0
```

To roll back on the marketplace side:

1. Revert the commit that bumped the version
2. Re-tag the previous release:
   ```bash
   git tag my-plugin--v1.1.0 <previous-commit-sha>
   git push origin my-plugin--v1.1.0
   ```
3. Update `marketplace.json` to point to `1.1.0` if version is pinned there

## Renaming a plugin

Never rename a published plugin by changing its folder name and `plugin.json` → `name` alone — existing users will lose updates.

Instead, add a `renames` entry in `marketplace.json`:

```json
{
  "renames": {
    "old-plugin-name": "new-plugin-name"
  }
}
```
