# atelier-ui: audit of plan v2 and implementation plan

Date: 2026-12-06.

## Part A. Audit of plan v2

Findings are ranked by how much they would cost if left in.

### A1. Blocking

1. **"Reuse the three existing skills as routes" cannot work as a dependency.** `building-distinctive-ui`, `reviewing-ui-quality` and `maintaining-ui-design-system` are org-synced skills. A skill cannot load another skill's files, and `npx skills add <org>/atelier-ui` will not install them. Fix: reuse their *content* (port and trim it into atelier references), not the skills. atelier stays self-contained. This also answers open question 1.
2. **Node 22 requirement does not match the machines.** The default `node` here is 20.15. Node 22's global `WebSocket` is the only reason given for 22. Fix: drive Chrome over `--remote-debugging-pipe` (CDP over fd 3/4, NUL-delimited JSON). No WebSocket, zero deps, works on Node 20+. Playwright fallback is dropped from v1: one code path, one test surface.
3. **The Stop hook as `hooks/stop-gate.json` is not an installable format.** Skills installers copy the folder; they do not merge hooks into `.claude/settings.json`. And "up to three rounds" needs state the hook does not have. Fix: ship `scripts/stop-gate.mjs` plus a documented settings snippet. The script uses the `stop_hook_active` input flag and a round counter in `.atelier/state.json`; it limits linting to files changed in git, and blocks with exit 2 only for P0/P1 findings in those files.

### A2. Correctness

4. **One token file per `DESIGN.md` is too narrow.** Tailwind v3 keeps tokens in `tailwind.config.*` and in `globals.css`. Fix: `token_files: [..]` and one `source_hash` over their concatenated contents.
5. **"Interoperable with shadcn design-system tooling that reads root DESIGN.md with YAML frontmatter" is unverified.** Keep the frontmatter small (three keys) and do not claim interop in docs until it is tested.
6. **"source-only or needs-rendered-page flag" per lint rule is meaningless in a source linter.** Every lint rule is source-only. Rendered checks belong to `verify-browser`. Drop the flag.
7. **Three overlapping suppression mechanisms** (inline ignore, config ignore file, waivers). Fix: two. Inline `atelier-ignore <rule-id>` for one line; `.atelier/waivers.json` (`rule`, optional `path` glob, `reason`) for everything else. Both report unused entries.
8. **Low-precision starter rules.** "hero-metric template" and "numbered markers" cannot be found by regex with useful precision; they would break the false-positive target of under 1 in 20. Fix: move both to the critique rubric (judgment), keep them out of the linter.
9. **Contrast "computed" in a zero-dependency verifier.** Feasible only where text sits on a solid ancestor background. Everything else (gradients, images, transparency chains, overlays) is `unverifiable`, as the plan already says. Make that the default, not the exception.

### A3. Scope and cost

10. **Ten references for one skill, with overlap.** `craft.md` overlaps `modes.md` and `anti-slop.md`; `app-patterns.md` and `web-patterns.md` are small in v1. Fix: eight references (`init`, `build`, `steer`, `audit`, `modes` (includes craft defaults per mode), `anti-slop`, `patterns` (app first, web second), `tokens`).
11. **Cross-model behavior evals every iteration are expensive.** Fix: v1 automates what is deterministic (script tests, fixtures, a structural check on the skill) and ships the trigger set and three behavior briefs with a rubric for manual or scheduled runs. Cross-model runs are a release gate, not a dev loop.
12. **Real-repo validation needs a production app checkout, which is not on this machine.** v1 is validated against fixtures only; the false-positive rate stays unmeasured until a real-repo run (open question 3 is still open).

### A4. Kept as is

Memory contract (never overwrite, report staleness, don't rewrite), the four modes, mode-aware verbs, the P0 to P3 format, auto-fix limited to touched files, waivers and "ship as is", no network, no telemetry.

### Answers to the open questions (defaults, change if wrong)

1. Standalone, with content ported from the three skills (A1.1).
2. Stop hook is opt-in and documented as running outside model approval.
3. Open: needs a production app checkout.
4. ERB, HAML and Slim are in v1 for the linter (the cost is one file extension list); ViewComponent `.rb` templates are scanned only when they live as sidecar `.html.erb`.

## Part B. Implementation plan

Layout:

```
atelier-ui/
  SKILL.md
  references/  init build steer audit modes anti-slop patterns tokens
  templates/   PRODUCT.md DESIGN.md
  scripts/     lint-slop.mjs verify-browser.mjs check-memory.mjs stop-gate.mjs
  evals/       triggers.json briefs.md rubric.md fixtures/{bad,clean}/
  test/        *.test.mjs   (node --test)
  README.md
```

Order (tests before code at each step):

1. **Fixtures and tests for `lint-slop`.** One seeded-bad fixture per rule, clean fixtures that must pass; tests for exit codes, JSON output, inline ignore, waivers and unused-ignore reporting.
2. **`lint-slop.mjs`.** Rules: `side-stripe`, `gradient-text`, `glass-glow`, `purple-blue-gradient`, `nested-card`, `eyebrow-label`, `focus-removed`, `icon-button-unlabeled`, `transition-all`, `h-screen`. `components/ui` is skipped for focus and labelling rules.
3. **`check-memory.mjs` + tests.** Schema check of both files, `source_hash` versus current token files, exit 1 when stale or missing fields. Read-only.
4. **`verify-browser.mjs`.** CDP over pipe; screenshots at 320/390/768/1440, horizontal overflow, console errors, reduced-motion and dark emulation, 200% text zoom overflow, tab walk (stops, visible focus, stuck focus), contrast with `unverifiable`. Refuses non-localhost URLs. Test: one end-to-end run against a local static fixture server, skipped if Chrome is absent.
5. **`stop-gate.mjs` + test.** Round counter, `stop_hook_active`, changed-files scope, P0/P1 only blocks.
6. **Skill content.** `SKILL.md` router (under 200 lines), eight references (each under 300 lines, TOC past 100), two templates. Content ported from the three existing skills, plus modes, verbs and the memory contract.
7. **Evals.** `triggers.json` (12 should, 12 should-not), three briefs and the rubric; `test/skill.test.mjs` checks structure limits (line counts, description length, links one level deep, every reference reachable).
8. **README** with install, hook snippet and the hook-approval caveat.

Done means: `node --test` passes on Node 20 and 22, lint is clean on clean fixtures and flags every bad fixture, `verify-browser` produces a report against the fixture page.

## Part C. Status (2026-12-06)

Steps 1 to 8 are done. `npm test` passes 43 tests on Node 20.15 and 22.18, including an end-to-end `verify-browser` run against `evals/fixtures/pages/bad.html`.

Changes made during the build:
- No `lib.mjs`: `stop-gate` imports `lint` from `lint-slop` directly.
- `eyebrow-label` now fires only when the label sits directly before a heading. The first version flagged table header rows, badges and footer headings.
- Linter blanks its own `atelier-ignore` directives before matching (a rule id inside the comment matched itself).
- `verify-browser` ignores favicon 404s and does not repeat dark-mode contrast failures already reported in light mode.

False-positive spot check (manual review of every finding, rules as defined):
- PDF-translation frontend (shadcn, 37 files): 48 findings, 0 false positives after the eyebrow fix (was 6 in 57 before it).
- screenshot-to-code frontend (shadcn, 41 files): 3 findings, 0 false positives.

Evals run: see `evals/results-2026-12-06.md` (with skill 30/30, without 25/30 on Sonnet; trigger set 25/25 on Haiku). They exposed three verifier bugs, now fixed.

Installed: symlinked at `~/.claude/skills/atelier-ui`; the repo is `git init`ed (no commits).

## Part D. Three skills (2026-12-06)

The repo is now split into `skills/atelier-ui`, `skills/design-from-site` and `skills/design-evolve`. Each installs on its own, and shared files are copied by `scripts/sync-shared.mjs`; a test fails on drift.

- **design-from-site:**
  - `extract-site.mjs` measures a live site over CDP: colours by role, type per role, spacing, radius, shadows, motion, breakpoints, components, dark mode, brand assets, and screenshots at 1440 and 390.
  - An own site produces the root DESIGN.md (it never overwrites; it diffs and asks). A reference site produces `design-references/<domain>.md`, with a do-not-copy list.
  - `check-memory` accepts `source_url` in place of `token_files` (P3 `site-extracted`).
- **design-evolve:**
  - `scan-usage.mjs` reports used, unused and undefined tokens, repeated raw values and the scales in use.
  - The skill classifies evidence as promote, retire, fix drift or clarify. It writes only approved diffs and logs decisions to `.atelier/design-log.md`.
- **atelier-ui:** after build and steer it appends qualifying items to `.atelier/design-proposals.md`. Init's refresh defers to design-evolve when that skill is installed.
- **Docs:** README rewritten for users; `AGENTS.md` added for agents working on the repo.

`npm test`: 63 tests pass. Second-round evals are in `evals/results-2026-12-06.md`:
- the table brief on Haiku, Sonnet (repeat) and Opus
- a real Next.js + shadcn seed
- a 51-prompt three-skill trigger test (51/51)
- one functional run each of design-from-site and design-evolve

Not done:
- Validation on a real production repo (no checkout on this machine).
- A faithful reference-image re-run (the images are no longer in ~/Downloads).
- More repeats per arm, and more briefs on the Next seed.
- `npx skills add` distribution, untested.

## Part E. One skill (2026-12-06)

Three skills were harder to use than one. `design-from-site` and `design-evolve` are now routes inside `atelier-ui`: **site** (`references/site.md`) and **evolve** (`references/evolve.md`), with `extract-site.mjs`, `scan-usage.mjs` and `templates/REFERENCE.md` moved into `skills/atelier-ui/`. Building and improving generated UI is the core job; the design-memory routes support it. Removed: the two skill folders, `scripts/sync-shared.mjs` and its drift test. The trigger set merged into one list (31 positives, 20 near-misses).

`extract-site` and `verify-browser` now pin `prefers-color-scheme: light` for their default pass. Before this, headless Chrome inherited macOS Dark mode and measured the dark theme as the main one.

Trigger test re-run after the merge: 51/51 on Haiku (see `evals/results-2026-12-06.md`). Behaviour evals not re-run.

## Part F. Plugin packaging (2026-12-06)

atelier-ui installs as a plugin from `encoreshao/atelier-ui`: Claude Code (`.claude-plugin/plugin.json` + `marketplace.json`), Codex (`.codex-plugin/plugin.json` + `.agents/plugins/marketplace.json`) and Gemini CLI (`gemini-extension.json`). Every manifest points at `skills/`. `test/manifests.test.mjs` keeps names and versions in step.

Verified: `claude plugin validate .` passes, and a local marketplace install into a throwaway config loads the one skill (~200 always-on tokens), with scripts running from the installed copy. Not verified: the Codex install (the local CLI is 0.46, which has no plugin command) and the Gemini install (CLI not installed). License: MIT.

## Part G. Generative DESIGN.md (2026-12-06)

`DESIGN.md` was a list of rules and a role-to-token map; an agent could not build a new screen from it. It now follows the open DESIGN.md format: YAML tokens (colours, typography levels, spacing, radii, motion) and component recipes that reference them, then ten prose sections including Voice & Content Strategy and Do's and Don'ts. `token_files` and `source_hash` stay for drift checks. Studied for this: dembrandt (site token extraction) and the format's own linter. Nothing was added as a dependency; the useful parts are reimplemented in the skill's scripts:

- `check-memory`: a small YAML reader, plus format checks (missing primary or typography, broken `{token}` references, component contrast with hex, rgb and OKLCH support, missing, duplicate or out-of-order sections, `omitted`, units). The old `copied-value` rule is gone: values now belong in the YAML.
- `extract-site`: hides fixed cookie and consent overlays (never accepts them), captures hover and focus states with forced pseudo-classes, samples copy voice, skips horizontal margins (auto-centring skewed the spacing scale), and writes `DESIGN.draft.md` with roles, levels, scales and component recipes. Monochrome sites take primary from their strongest filled button.
- Template, eval seed, and the init, site, evolve, build and tokens references updated. Tests: 60 pass. Checked by hand on ui.shadcn.com.

Not done: class-based dark mode, states beyond hover and focus, multi-page merging beyond summed tallies.
