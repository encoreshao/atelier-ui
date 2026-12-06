# atelier-ui

One agent skill that makes the frontend UI coding agents generate look and work like a designer made it. It builds, adjusts and audits pages in your repo, follows your `PRODUCT.md` and `DESIGN.md`, and checks its own work with a linter and a real headless browser.

Ask in plain words: "Build the orders table page", "make this dashboard quieter", "audit the settings page". Keeping the design system written down is built in, and it serves that core job:

```
DESIGN.md (from code or a URL) ──▶ build / steer UI ──▶ .atelier/design-proposals.md
            ▲                                                        │
            └──────────────── evolve route (on demand) ◀─────────────┘
```

Works with any stack. Best tested on React, Next.js, Tailwind and shadcn, and on Rails ERB and ViewComponent. The scripts need Node 20+ and nothing else: no `npm install` and no network. The browser checks also need Chrome or Chromium.

---

## Quick start

**1. Install** as a plugin.

**Claude Code**, inside a session:

```
/plugin marketplace add encoreshao/atelier-ui
/plugin install atelier-ui@atelier-ui
```

Or from your terminal:

```sh
claude plugin marketplace add encoreshao/atelier-ui
claude plugin install atelier-ui@atelier-ui
```

Restart Claude Code to load it. Update with `claude plugin update atelier-ui` (restart again); remove with `claude plugin uninstall atelier-ui`. If you had the skill copied or symlinked into `~/.claude/skills/atelier-ui`, delete that first so it doesn't load twice.

**Other agents:**

| Agent | Install | Update |
|---|---|---|
| Codex | `codex plugin marketplace add encoreshao/atelier-ui`, then `codex plugin add atelier-ui@atelier-ui`; start a new session | `codex plugin update atelier-ui` |
| Gemini CLI | `gemini extensions install https://github.com/encoreshao/atelier-ui` | `gemini extensions update atelier-ui` |

Without a plugin system, copy `skills/atelier-ui` into your agent's skills folder (`~/.claude/skills/`, `~/.agents/skills/`, or `<your-repo>/.claude/skills/`). From a clone, a symlink keeps it current: `ln -s "$PWD/skills/atelier-ui" ~/.claude/skills/atelier-ui`.

**2. Open your app's repo in your agent and just ask.** The skill picks the right route from the request. No commands to learn. You can also call it directly: `/atelier-ui:atelier-ui` in Claude Code with the plugin, `/atelier-ui` with a copied skill.

**3. First time in a repo?** Ask: *"Set up PRODUCT.md and DESIGN.md for this repo."* atelier-ui reads your code and tokens, asks up to five questions, and shows you both files before writing them.

---

## What it does

### Build, steer, audit (the core)

Every task starts the same way. The skill reads `PRODUCT.md` (who the product is for, its tone, and its default "surface mode") and `DESIGN.md` (your colour roles, type, spacing and motion, mapped to your real token names). Then it routes the task:

| You ask | It does |
|---|---|
| "Build a page / component / redesign" | Plans the surface, rejects three generic defaults, builds with your components and tokens, then verifies it |
| "Build it like this screenshot / mockup" | Keeps the reference's structure, replaces its brand, and drops invented proof (fake logos, stats, testimonials) |
| "Make it bolder / quieter / simpler / harden / responsive / polish" | Makes a targeted change to the existing UI, nothing else |
| "Audit / critique / review this UI" | Gives prioritised findings (P0–P3) with evidence; it fixes nothing unless asked |
| "Dark mode / tokens / Tailwind v4 / shadcn theme" | Token and theming work |

It always ends with a report: **Changed**, **Reused**, **Verified** (each check it actually ran) and **Open** (what it did not verify, and why).

Two surface modes show how it adapts. **Operate** (dashboards, tables, forms) means dense, quiet and fast. **Persuade** (landing pages) means bolder hierarchy and one call to action. There are also **Read** and **Experience**.

### Site route: DESIGN.md from a URL

```
You: Generate a DESIGN.md from https://our-product.com and https://our-product.com/pricing
```

- Opens up to 5 pages in a fresh headless Chrome. It measures computed colours by role, type per role, spacing, radius, shadows, motion, breakpoints, buttons, inputs and cards, and dark mode. It also takes screenshots at 1440 and 390 wide.
- Labels every section **measured**, **inferred** or **not measurable**, so you know what to double-check.
- **Your own site** → root `DESIGN.md`. Never overwrites one that exists; it shows a diff first.
- **Someone else's site** → `design-references/<domain>.md`. It records structure, with a "Brand assets: do not copy" list and up to three "What to borrow" ideas.

### Evolve route: keep DESIGN.md honest

```
You: Our DESIGN.md feels out of date. Improve it based on what we actually do.
```

It gathers evidence: unused and undefined tokens, hard-coded colours and arbitrary values that keep recurring, waivers, and the proposals logged after each build or steer task. Optionally it also checks the live site. It then proposes changes in four kinds:

- **Promote** a recurring value into a token or role
- **Retire** a dead token
- **Fix drift** between the doc and the code
- **Clarify** a rule people keep waiving

You approve each item. Only then does it edit `DESIGN.md`, update the hash, and log the decision in `.atelier/design-log.md`. It never edits your code; code changes are listed as follow-ups.

---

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
  - token names that don't exist, and hex values copied into `DESIGN.md`
- **extract-site**:
  - Public http(s) only, at most 5 URLs, no crawling.
  - Uses a fresh profile, so no cookies or logins. A cookie banner can skew the results.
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

## FAQ

- **Do I need PRODUCT.md and DESIGN.md?** No. Without them atelier-ui uses your token files and existing screens, and offers to create the files once.
- **Will it change my design system on its own?** No. DESIGN.md changes always need your approval. Build and steer only append proposals; the evolve route proposes edits, and you decide.
- **Will the site route copy another company's brand?** No. Reference sites are recorded as structure, with an explicit do-not-copy list, and never written into your root DESIGN.md.
- **No dev server or Chrome?** The skill still works. The report says which checks were not run. They never claim "verified" for a check they skipped.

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

Eval results: [evals/results-2026-12-06.md](evals/results-2026-12-06.md).

## License

MIT. See [LICENSE](LICENSE).
