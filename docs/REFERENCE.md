# atelier-ui reference

Technical details behind the [README](../README.md): the files the skill writes, its scripts, the optional finish gate, and how the repo is laid out.

## DESIGN.md format

`DESIGN.md` uses the open DESIGN.md format: design tokens in YAML front matter (`colors`, `typography`, `spacing`, `rounded`, `motion`, and `components` recipes that reference them as `{colors.primary}`), then prose sections in a fixed order: Overview, Colors, Typography, Layout, Elevation & Depth, Shapes, Motion & Micro-interaction, Voice & Content Strategy, Components, Do's and Don'ts. A section you don't need goes under `omitted:` with a reason. atelier-ui adds `token_files`, `source_hash` and `generated_at` so it can tell when the code has moved on. See `skills/atelier-ui/templates/DESIGN.md`.

## Files in your repo

| File | Written by | Commit it? |
|---|---|---|
| `PRODUCT.md` | init route (you approve) | yes |
| `DESIGN.md` | init, site or evolve route (you approve) | yes |
| `design-references/*.md` | site route (reference sites) | your call |
| `.atelier/design-proposals.md` | build and steer tasks | yes: it is the queue for the evolve route |
| `.atelier/design-log.md` | evolve route | yes |
| `.atelier/waivers.json` | you or the agent, each entry with a reason | yes |
| `.atelier/verify/`, `.atelier/extract/`, `.atelier/state.json`, `.atelier/open-findings.md` | scripts | no |

Add these to your repo's `.gitignore`:

```
.atelier/verify/
.atelier/extract/
.atelier/state.json
.atelier/open-findings.md
```

---

## Scripts (run them yourself too)

The agent runs these for you. You can run them directly from your repo root. `<skills>` is where you installed the skill, for example `~/.claude/skills`. Exit codes: **0** clean, **1** findings, **2** tool error.

```sh
node <skills>/atelier-ui/scripts/check-memory.mjs                     # are PRODUCT.md / DESIGN.md complete and current?
node <skills>/atelier-ui/scripts/check-memory.mjs --hash app/globals.css   # source_hash for DESIGN.md frontmatter
node <skills>/atelier-ui/scripts/lint-slop.mjs app components         # slop and accessibility lint
node <skills>/atelier-ui/scripts/verify-browser.mjs http://localhost:3000/orders   # widths, keyboard, contrast, dark, motion
node <skills>/atelier-ui/scripts/extract-site.mjs https://example.com https://example.com/docs
node <skills>/atelier-ui/scripts/scan-usage.mjs                    # token usage, dead/undefined tokens, repeated raw values
```

Script details

- **lint-slop** rules:
  - `side-stripe`, `gradient-text`, `glass-glow`, `purple-blue-gradient`, `nested-card`, `eyebrow-label`
  - `focus-removed`, `icon-button-unlabeled`, `transition-all`, `h-screen`, `placeholder-copy`

  Scans `.tsx .jsx .css .scss .html .erb .haml .slim`, and skips `node_modules`, dot-folders, `dist`, `build`, `vendor`, `coverage`, `out` and `tmp`. Suppress a finding with `atelier-ignore <rule-id>` on the same or the previous line, or with a waiver in `.atelier/waivers.json`: `[{"rule": "h-screen", "path": "app/kiosk/**", "reason": "fixed-viewport kiosk"}]`. Unused ignores and waivers are reported.
- **verify-browser**:
  - Localhost only; every non-local request is blocked.
  - Renders at 320, 390, 768 and 1440 wide, in light and dark.
  - Checks horizontal overflow, console errors, the tab order and focus visibility, WCAG contrast, reduced motion, and 200% text zoom.
  - Writes screenshots and `report.json` to `.atelier/verify/`.
  - Contrast over gradients or images is reported as *unverifiable*, never as a pass.
  - Finds Chrome automatically; otherwise set `CHROME_PATH` or pass `--chrome`.
- **check-memory** never writes. It reports:
  - missing files or sections, and an invalid default mode
  - a stale `source_hash` (the token files changed since `DESIGN.md` was written)
  - code token names cited in `DESIGN.md` that don't exist in the token files
  - `DESIGN.md` format problems: no `primary` colour, no typography, `{token}` references that don't resolve, component text below 4.5:1 contrast (hex, rgb and oklch), missing or duplicate sections, sections out of order, bad units
- **extract-site**:
  - Writes `report.json`, screenshots and `DESIGN.draft.md`: a first draft in the DESIGN.md format, with measured colour roles, typography levels, spacing scale, radii, motion, component recipes (including hover), focus styles and a copy-voice sample. Each section has a token table that traces values to their CSS variable and to where they appear on the page.
  - Hides fixed cookie and consent overlays before measuring. It never clicks "accept".
  - Public http(s) only, at most 5 URLs, no crawling.
  - Uses a fresh profile, so no cookies or logins. A consent wall that blocks the whole page can still skew the results.
  - Dark mode switched by a CSS class can't be detected; the skill says so rather than guessing.
- **scan-usage** is read-only. It reads token files from `DESIGN.md`'s `token_files`, or falls back to all CSS. It reports:
  - tokens used, unused and undefined
  - raw hex and arbitrary Tailwind values used 2 or more times
  - the text, radius and shadow scales in use



---

## Optional: finish gate for Claude Code

atelier-ui always runs its checks inline. The Stop hook makes them hard to skip: the agent can't finish while P0/P1 lint findings remain in the files it changed. Add this to `.claude/settings.json` in your repo, with `<skill>` set to the installed skill folder (for a plugin install, `~/.claude/plugins/cache/atelier-ui/atelier-ui/<version>/skills/atelier-ui`; for a copy, `~/.claude/skills/atelier-ui`):

```json
{
  "hooks": {
    "Stop": [
      { "hooks": [{ "type": "command", "command": "node <skill>/scripts/stop-gate.mjs", "timeout": 120 }] }
    ]
  }
}
```

- Lints only files changed in git. Blocks only on P0/P1, and at most 3 rounds per turn. After that it writes `.atelier/open-findings.md` and lets the agent stop.
- Set `ATELIER_URL=http://localhost:PORT/path` to include the browser check.
- Say "ship as is" and the agent creates `.atelier/ship-as-is`, which lets one stop through.

**Hooks run shell commands with your permissions on every stop.** Read the script before enabling it.

---

## For contributors

```
skills/
  atelier-ui/        SKILL.md, references/, templates/, scripts/ (lint, verify, check-memory, extract-site, scan-usage, stop-gate, cdp)
.claude-plugin/      Claude Code plugin + marketplace manifests
.codex-plugin/, .agents/plugins/   Codex plugin + marketplace manifests
gemini-extension.json              Gemini CLI extension manifest
evals/               trigger sets, behaviour briefs, rubric, seed app, fixtures, results
test/                node --test suite
docs/PLAN.md         design notes and status
AGENTS.md            instructions for coding agents working on this repo
```

```sh
npm test                              # all tests; browser tests skip when Chrome is absent
```

Eval results: [evals/results-2026-12-06.md](../evals/results-2026-12-06.md).
