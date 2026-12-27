# GitHub Pages UI — Specification

**Status:** Draft v1 · 2026-12-26
**Owner:** @vpmoon
**Scope:** Static UI for the `dev-digest-ai-marketplace` repository, hosted on GitHub Pages.

---

## 1. Overview

A static, single-page web application that lets developers **search, browse, and inspect** all artifacts in the marketplace (plugins, skills, agents, commands, hooks) and copy install commands for Claude Code. No backend — all data is a pre-built JSON index served alongside the HTML.

### 1.1 Primary Users

- Developers discovering Claude Code plugins they want to install.
- Contributors wanting to see what's already in the marketplace before submitting.

### 1.2 In Scope (v1)

1. Full-text search across plugin metadata + README + skill bodies + agent/command bodies.
2. Card-based listing of plugins with key metadata.
3. One-click copy of install command for each plugin.
4. Detail view (deep-linkable) with rendered README, skills, agents, commands, hooks, frontmatter, tools/permissions, and dependencies.
5. Dark theme only.
6. English UI only.

### 1.3 Out of Scope (v1, candidates for v2)

- GitHub live stats (stars, last-updated via GitHub API).
- Favorites / bookmarks in localStorage.
- Faceted filters (tags, license, author).
- Interactive "Submit Plugin" wizard.
- README inline preview on card (hover/expand).
- Light theme / theme toggle.
- Ukrainian or other localization.
- Server-side rendering / SEO beyond basic meta tags.

---

## 2. Goals & Non-Goals

### Goals

- **Discoverability:** A user typing "I need a skill for X" should see all relevant artifacts within one query.
- **Zero-friction install:** From landing page to installed plugin in under 30 seconds.
- **Transparency:** A user can inspect exactly what a plugin does (every skill, agent, command, hook) before installing — no cloning the repo.
- **Static-first:** Works on GitHub Pages with no backend, no serverless functions, no external paid services.

### Non-Goals

- Account system, ratings, reviews, comments.
- Real-time collaboration or any write path from the UI.
- Replacing the Claude Code CLI as the install mechanism.

---

## 3. User Stories

| # | As a… | I want to… | So that… |
|---|---|---|---|
| US-1 | developer | type a free-form query and see matching plugins/skills/agents as cards | I find what I need without reading the whole repo |
| US-2 | developer | click a card and see the full README rendered | I understand how the plugin works before installing |
| US-3 | developer | copy the install command from the detail page | I can run it in my terminal immediately |
| US-4 | developer | share a link to a specific plugin | a teammate lands directly on that plugin page |
| US-5 | developer | inspect skill frontmatter (allowed-tools, model, etc.) | I know what permissions the plugin needs |
| US-6 | developer | see what agents / commands / hooks a plugin contributes | I understand its full footprint before installing |
| US-7 | contributor | browse existing plugins | I avoid duplicating something that already exists |

---

## 4. Functional Requirements

### 4.1 Search

- **FR-S1** A single search input is the landing page's primary element.
- **FR-S2** Search runs client-side via **Fuse.js** against a pre-built index.
- **FR-S3** Searchable fields (with Fuse weights, tunable):
  - `name` (weight 1.0)
  - `displayName` (1.0)
  - `keywords[]` (0.9)
  - `description` (0.7)
  - `skills[].name` + `skills[].description` (0.7)
  - `agents[].name` + `agents[].description` (0.7)
  - `commands[].name` + `commands[].description` (0.7)
  - `readme` (0.4)
  - `skills[].body` + `agents[].body` + `commands[].body` (0.3)
- **FR-S4** Search is fuzzy (`threshold: 0.4`) and debounced at 150ms.
- **FR-S5** Results update live as the user types.
- **FR-S6** Empty query: show all plugins sorted alphabetically.
- **FR-S7** Zero-results state: show an "No matches" message + link to CONTRIBUTING.md suggesting the user open a plugin request issue.
- **FR-S8** The search bar is preserved in the URL as `?q=<query>` so queries are shareable.
- **FR-S9** Match highlights: matched substrings bolded in the card's title/description (via Fuse `includeMatches`).

### 4.2 Plugin Cards (listing)

Each result is rendered as a **card**:

```
┌─────────────────────────────────────────┐
│ my-plugin-name                 v1.0.0   │
│ ─────────────────────────────────────── │
│ Short description from plugin.json      │
│ (1–2 lines, clamp with ellipsis)        │
│                                         │
│ 🏷 keyword1  keyword2  keyword3          │
│                                         │
│ 📦 3 skills · 1 agent · 2 commands      │
│                                         │
│ MIT · vpmoon        [Copy install] [↗]  │
└─────────────────────────────────────────┘
```

- **FR-C1** Card fields: `displayName || name`, `version`, `description` (clamped), `keywords[]` (first 5), counts of skills/agents/commands/hooks, `license`, `author.name`.
- **FR-C2** Clicking anywhere on the card (except the two action buttons) navigates to the detail view.
- **FR-C3** `[Copy install]` button copies `claude plugin install <name>@dev-digest-ai-marketplace` to clipboard and shows a 2s toast "Copied!".
- **FR-C4** `[↗]` button opens the plugin folder on GitHub in a new tab.
- **FR-C5** Grid layout: CSS grid, min card width 320px, auto-fill.

### 4.3 Install Command

- **FR-I1** The canonical install command for each plugin is `claude plugin install <name>@dev-digest-ai-marketplace`.
- **FR-I2** Exposed in two places: card quick-action button, and a prominent "Install" block on the detail page.
- **FR-I3** Detail-page install block also shows the **first-time setup** command for users who have not yet added the marketplace:
  ```
  # First time? Add the marketplace:
  claude plugin marketplace add vpmoon/dev-digest-ai-marketplace

  # Install the plugin:
  claude plugin install <name>@dev-digest-ai-marketplace
  ```
- **FR-I4** Each code block has its own `[Copy]` button.

### 4.4 Detail View

Opened via hash route `#/plugin/<name>` (see §6.2).

**Layout:** two columns on desktop (≥900px), stacked on mobile.

- **Left sidebar (sticky):** anchor navigation listing sections present in the plugin (Overview, Install, README, Skills, Agents, Commands, Hooks, Changelog). Sections not present in the plugin are omitted from the sidebar.
- **Right content:** vertically scrolling sections.

```
┌──────────────┬────────────────────────────────────────┐
│ On this page │ # my-plugin-name  v1.0.0  [MIT]        │
│              │ Short description from plugin.json     │
│ • Overview   │                                        │
│ • Install    │ ## Overview                            │
│ • README     │ Metadata table: author, version,       │
│ • Skills (3) │ license, keywords, source folder link  │
│ • Agents (1) │                                        │
│ • Commands   │ ## Install                             │
│ • Hooks      │ code blocks + copy buttons (FR-I3)     │
│ • Changelog  │                                        │
│              │ ## README                              │
│              │ rendered markdown from README.md       │
│              │                                        │
│              │ ## Skills                              │
│              │ accordion per skill (see FR-D4)        │
│              │ ...                                    │
└──────────────┴────────────────────────────────────────┘
```

#### 4.4.1 Overview section

- **FR-D1** Metadata table: `name`, `displayName`, `version`, `license`, `author`, `keywords[]`, link to source folder on GitHub (`github.com/vpmoon/dev-digest-ai-marketplace/tree/main/plugins/<name>`).
- **FR-D2** If `plugin.json` contains a `dependencies` field (currently not standardized — see §10), render it as a list with install hints. Otherwise, section is omitted.

#### 4.4.2 README section

- **FR-D3** Render `README.md` as HTML using **marked** + **DOMPurify**.
- Relative image/asset links in the README are rewritten to `https://raw.githubusercontent.com/vpmoon/dev-digest-ai-marketplace/main/plugins/<name>/<path>`.
- Code blocks: syntax highlighting via `highlight.js` (or Prism — TBD).
- Each `<h2>`/`<h3>` in the README gets an anchor for in-page linking.

#### 4.4.3 Skills section

- **FR-D4** For each `SKILL.md` found under `plugins/<name>/skills/*/SKILL.md`, render an **accordion item**:
  - Header: `<skill-name>` · 1-line description from frontmatter.
  - Expanded body contains:
    - **Frontmatter table:** every frontmatter key/value (`name`, `description`, `allowed-tools`, `model`, etc.) displayed as a compact two-column table. Unknown fields included — the UI does not filter.
    - **Tools / permissions:** if `allowed-tools` (or `tools`) present, rendered as a highlighted chip list with a warning icon when the skill requests broad tools (e.g. `Bash`, `Write`).
    - **Body:** full skill prompt rendered as markdown (same pipeline as README).
    - **Source link:** `View on GitHub →` → direct blob link.

#### 4.4.4 Agents section

- **FR-D5** Same accordion pattern as Skills, applied to any `.md` files under `plugins/<name>/agents/*.md`.
- Frontmatter table surfaces `name`, `description`, `tools`, `model` (plus any custom fields).

#### 4.4.5 Commands section

- **FR-D6** Same pattern, for `plugins/<name>/commands/*.md`.
- Frontmatter: `description`, `argument-hint`, `allowed-tools`, `model`.

#### 4.4.6 Hooks section

- **FR-D7** If `plugins/<name>/hooks.json` (or similar) exists, render as a syntax-highlighted JSON block with a short human summary ("3 hooks: PreToolUse, PostToolUse, Stop").

#### 4.4.7 Changelog section

- **FR-D8** Render `CHANGELOG.md` as markdown. Highlight the current version's entry.

---

## 5. Non-Functional Requirements

- **NFR-1** First contentful paint ≤ 1.5s on a cold load over 3G Fast (simulated).
- **NFR-2** Total JS bundle (gzipped) ≤ 150 KB (Vite + React + marked + DOMPurify + Fuse.js + highlighter).
- **NFR-3** `search-index.json` size budget: ≤ 2 MB gzipped. If exceeded, revisit the "single file" index decision (§7).
- **NFR-4** Lighthouse scores: Performance ≥ 90, Accessibility ≥ 95, Best Practices ≥ 95.
- **NFR-5** Accessibility: WCAG 2.1 AA — keyboard navigation for search → results → cards → detail; focus-visible rings; sufficient contrast in dark theme; `prefers-reduced-motion` respected.
- **NFR-6** Browser support: latest 2 versions of Chrome, Firefox, Safari, Edge. No IE11.
- **NFR-7** Zero runtime network calls outside GitHub Pages origin (no analytics, no fonts CDN, no GitHub API in v1).
- **NFR-8** All user-supplied markdown is sanitized via DOMPurify before injection.

---

## 6. Architecture

### 6.1 Stack

- **Framework:** Vite + React + TypeScript.
- **Routing:** hash-based (`react-router-dom` `HashRouter`). No server rewrites needed.
- **Search:** Fuse.js, index loaded once on first interaction.
- **Markdown:** `marked` + `DOMPurify` + `highlight.js` (or Prism).
- **Styling:** CSS Modules or Tailwind (TBD — see §10).
- **State:** React Context for index + current query; URL for routing + search `?q=`.

### 6.2 Routing

| Route | Screen |
|---|---|
| `/` or `/#/` | Landing + search |
| `/#/?q=foo` | Landing with pre-filled query |
| `/#/plugin/<name>` | Detail view |
| `/#/plugin/<name>/<section>` | Detail view scrolled to section (e.g. `skills`, `agents`) |
| anything else | 404 screen with "back to search" |

**Note on sub-anchors under HashRouter:** a URL can only contain one `#`, so classic in-page anchors like `/#/plugin/foo#skills` are invalid. The section is therefore encoded as a route segment. If the segment is not a valid section id for that plugin, the detail page still renders — the scroll effect is just skipped (no 404).

### 6.3 Data flow

```
build time:                       runtime (browser):
┌────────────────────────┐        ┌─────────────────────────────┐
│ scripts/build-index.ts │        │ fetch('/search-index.json') │
│  ├── read plugins/**   │  ───►  │          │                   │
│  ├── parse frontmatter │        │          ▼                   │
│  ├── read README/MD    │        │   Fuse.js index             │
│  └── write index.json  │        │          │                   │
└────────────────────────┘        │  search → filter → render   │
                                  └─────────────────────────────┘
```

### 6.4 Hosting (OPEN — see §10)

Site location (`/docs` folder on main vs `gh-pages` branch vs Actions `deploy-pages`) is not yet decided.

---

## 7. Data Model — `search-index.json`

Generated by `scripts/build-index.ts` on every build.

```jsonc
{
  "generatedAt": "2026-12-26T10:00:00Z",
  "marketplace": {
    "name": "dev-digest-ai-marketplace",
    "owner": "vpmoon",
    "homepage": "https://github.com/vpmoon/dev-digest-ai-marketplace",
    "installCommandPrefix": "claude plugin install",
    "marketplaceInstall": "claude plugin marketplace add vpmoon/dev-digest-ai-marketplace"
  },
  "plugins": [
    {
      "id": "my-plugin-name",
      "name": "my-plugin-name",
      "displayName": "My Plugin",
      "version": "1.0.0",
      "description": "Short description from plugin.json",
      "license": "MIT",
      "author": { "name": "...", "url": "...", "email": "..." },
      "keywords": ["ai", "testing"],

      "readme": "# Full README markdown...",
      "changelog": "## [1.0.0] - ...",

      "skills": [
        {
          "name": "skill-name",
          "description": "from frontmatter",
          "frontmatter": { "allowed-tools": ["Read", "Grep"], "model": "sonnet" },
          "body": "full skill markdown body",
          "path": "plugins/my-plugin-name/skills/skill-name/SKILL.md"
        }
      ],
      "agents": [
        {
          "name": "agent-name",
          "description": "...",
          "frontmatter": { "tools": "...", "model": "..." },
          "body": "...",
          "path": "plugins/my-plugin-name/agents/agent-name.md"
        }
      ],
      "commands": [
        {
          "name": "command-name",
          "description": "...",
          "frontmatter": { "argument-hint": "...", "allowed-tools": "..." },
          "body": "...",
          "path": "plugins/my-plugin-name/commands/command-name.md"
        }
      ],
      "hooks": {
        "present": true,
        "raw": { /* hooks.json contents */ },
        "summary": ["PreToolUse", "PostToolUse"],
        "path": "plugins/my-plugin-name/hooks.json"
      },

      "dependencies": [], // OPEN — see §10

      "paths": {
        "folder": "plugins/my-plugin-name",
        "readme": "plugins/my-plugin-name/README.md",
        "pluginJson": "plugins/my-plugin-name/.claude-plugin/plugin.json",
        "changelog": "plugins/my-plugin-name/CHANGELOG.md"
      },

      "stats": {
        "skillsCount": 3,
        "agentsCount": 1,
        "commandsCount": 2,
        "hooksCount": 3
      },

      "installCommand": "claude plugin install my-plugin-name@dev-digest-ai-marketplace"
    }
  ]
}
```

### 7.1 Source of truth per field

| Field | Source |
|---|---|
| `name`, `version`, `description`, `license`, `keywords`, `author`, `displayName` | `plugins/<name>/.claude-plugin/plugin.json` |
| `readme` | `plugins/<name>/README.md` |
| `changelog` | `plugins/<name>/CHANGELOG.md` |
| `skills[]` | glob `plugins/<name>/skills/*/SKILL.md` — YAML frontmatter + body |
| `agents[]` | glob `plugins/<name>/agents/*.md` — YAML frontmatter + body |
| `commands[]` | glob `plugins/<name>/commands/*.md` — YAML frontmatter + body |
| `hooks` | `plugins/<name>/hooks.json` if present |
| `dependencies` | OPEN — see §10 |

### 7.2 Index generation rules

- Only include plugins that are **registered in `.claude-plugin/marketplace.json`** (array `plugins`). This prevents half-done plugin folders from leaking into the UI.
- If a required file is missing, log a warning and skip that artifact (not the whole plugin).
- YAML frontmatter parsed with `gray-matter`.
- `readme` and `body` stored as raw markdown — rendering happens at runtime.

---

## 8. UI Structure & Layout

### 8.1 Global shell

```
┌──────────────────────────────────────────────────────┐
│  [Logo] dev-digest-ai-marketplace    [GitHub ↗]      │
├──────────────────────────────────────────────────────┤
│                                                      │
│   [ search input (autofocus on load) ]               │
│                                                      │
│   N plugins · last updated 2026-12-26                │
│                                                      │
├──────────────────────────────────────────────────────┤
│                                                      │
│   grid of cards (§4.2)                               │
│                                                      │
├──────────────────────────────────────────────────────┤
│  Footer: license · repo link · spec version          │
└──────────────────────────────────────────────────────┘
```

### 8.2 Detail view

See §4.4 — two-column, sticky anchor sidebar.

### 8.3 Theme

- Dark theme only.
- Palette: TBD during design pass. Baseline: neutral grey background (`#0e1116`-ish), high-contrast foreground, accent color for keywords/chips/CTAs.

### 8.4 Empty states

| Case | UI |
|---|---|
| Marketplace has 0 plugins | Hero "The marketplace is empty — be the first to contribute!" + CTA to CONTRIBUTING.md |
| Search has 0 results | "No plugins match `<query>`. Request one by opening an issue." |
| Plugin deep link not found | "Plugin `<name>` not found. It may have been removed. [Back to search]" |

---

## 9. Build Pipeline

### 9.1 New script: `scripts/build-index.ts`

- Reuses existing `scripts/` TypeScript infrastructure.
- Reads all registered plugins → emits `docs/search-index.json` (or wherever UI assets live — see §10).
- Runs on every build; idempotent.
- Fails the build if any registered plugin cannot be parsed.

### 9.2 GitHub Actions workflow

New workflow `.github/workflows/pages.yml`:

```
Trigger: push to main (paths: plugins/**, .claude-plugin/**, ui/**, scripts/**)
Steps:
  1. Checkout
  2. Setup Node 20
  3. npm ci
  4. npm run lint   (existing)
  5. npm run build:index   (new — runs scripts/build-index.ts)
  6. npm run build:ui      (new — runs vite build)
  7. Deploy (mechanism depends on §10 decision)
```

### 9.3 Local development

- `npm run dev` — Vite dev server with HMR, consuming a locally-generated `search-index.json` watched by `scripts/build-index.ts --watch`.
- `npm run build` — builds both index and UI into the configured output dir.

---

## 10. Open Questions

These must be resolved before implementation starts.

| # | Question | Candidates |
|---|---|---|
| OQ-1 | Where does the built site live? | (a) `/docs` folder on main, committed. (b) `gh-pages` branch. (c) GitHub Actions `deploy-pages` (no commit). |
| OQ-2 | How are plugin **dependencies** declared? Currently `plugin.json` has no `dependencies` field. | (a) Add `dependencies[]` to plugin.json schema + linter rule. (b) Read from an external `manifest.yml`. (c) Defer — omit dependencies section in v1. |
| OQ-3 | Styling approach? | (a) Tailwind. (b) CSS Modules. (c) Vanilla CSS with design tokens. |
| OQ-4 | Syntax highlighter for code blocks? | (a) highlight.js (smaller, auto-detect). (b) Prism (plugin ecosystem). (c) Shiki (prettier, bigger). |
| OQ-5 | Where does the UI source code live in the repo? | (a) `/ui` folder. (b) `/web` folder. (c) `/apps/web` (monorepo-ish). |
| OQ-6 | Base path handling. Project page URL will be `vpmoon.github.io/dev-digest-ai-marketplace/` — Vite `base` config needs to match hosting choice. | Depends on OQ-1. |
| OQ-7 | What happens for plugins **present in `plugins/` but not registered in `marketplace.json`**? | (a) Skip silently (current spec default). (b) Show as "unreleased" badge. (c) Fail the build. |
| OQ-8 | Should the build also validate that each plugin's generated card has all required fields, as a pre-deploy gate? | (a) Yes — extend existing linter. (b) No — rely on manual review. |
| OQ-9 | Analytics? (currently NFR-7 says no) | (a) None (current). (b) GoatCounter / Plausible self-host. (c) Add later. |
| OQ-10 | How to handle very large READMEs (e.g., >100 KB)? They bloat `search-index.json`. | (a) Keep as-is. (b) Truncate body in index + lazy-load full README at detail view time from a separate file. |

---

## 11. Decisions Log

Decisions already made during spec discussion (2026-12-26):

| # | Decision | Rationale |
|---|---|---|
| D-1 | UI stack: Vite + React + TypeScript | User-selected |
| D-2 | Routing: hash-based (`#/plugin/<name>`) | Works on GitHub Pages with zero config |
| D-3 | Detail view layout: single-page with sticky anchor sidebar | User-selected |
| D-4 | Theme: dark only in v1 | User-selected; light theme deferred to v2 |
| D-5 | Language: English only in v1 | User-selected |
| D-6 | Search library: Fuse.js | User-selected |
| D-7 | Index strategy: single `search-index.json` | User-selected; revisit if NFR-3 breached |
| D-8 | Scope: search + cards + install command + detail view | User-defined scope |

---

## 12. Future Work (v2+)

- GitHub stats via GitHub REST API (stars, last commit) — rate-limited to 60/hour unauth, so acceptable for a small marketplace.
- Favorites in localStorage.
- Faceted filters: by keyword, license, author, has-skills, has-agents.
- Light theme + toggle.
- i18n (Ukrainian).
- Interactive "Submit Plugin" wizard: generates a valid `plugin.json` skeleton the user can copy.
- Inline README preview on hover/expand within the card.
- RSS/Atom feed of new plugin versions.
