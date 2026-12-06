# AGENTS.md

Instructions for coding agents working **on this repo** (the skill itself). If you are a user's agent applying the skills to an app, read `skills/atelier-ui/SKILL.md` instead.

## What this repo is

One agent skill, `skills/atelier-ui/` (entry `SKILL.md`). Its core job is improving the UI and UX of agent-generated pages (build, steer, audit). The init, site and evolve routes keep `DESIGN.md` current in support of that. Scripts: `lint-slop`, `verify-browser`, `check-memory`, `extract-site`, `scan-usage`, `stop-gate`, and the helper `cdp`.

## Commands

```sh
npm test                 # whole suite (node --test); must pass before you finish
```

Browser tests (verify-browser, extract-site) skip when Chrome is absent. Say so when you report results.

## Rules

- **Self-contained.** The skill must work when its folder is copied alone. Import only from its own `scripts/`.
- **Scripts:** Node 20+ ESM, zero dependencies, no network except `extract-site`, which fetches only the user's URLs. Exit codes: 0 ok, 1 findings, 2 tool error. Every script exports its core function for tests and has a `--json` mode where it reports findings.
- **Skill file limits** (enforced by `test/skill.test.mjs`):
  - `SKILL.md`: 200 lines or fewer, with frontmatter `name` equal to the folder name. The description is third person, under 1024 characters, and contains "Use when".
  - `references/*.md`: 300 lines or fewer, and a `Contents:` line in the first 6 lines when over 100. Every reference is linked from `SKILL.md`, and links go one level deep only.
  - Every `*.mjs` in `scripts/` is named in `SKILL.md`, except the helper `cdp.mjs`.
- **Triggers:** when you change a description, update `evals/triggers.json`. That means 8 or more positives and 8 or more near-misses, with no prompt in both lists. Then re-run a trigger test (see `evals/results-*.md` for the method).
- **New lint rule:** add the rule to `RULES` in `lint-slop.mjs`, a bad fixture in `evals/fixtures/bad/`, a clean case if needed, and a backticked mention in `references/anti-slop.md`. The test enforces the last one.
- **No source attributions** in skill files. Content is written in this repo's own words.
- **Comments:** none by default. At most 1–2 lines on a non-obvious *why*.
- **Commits:** only when the user asks. Messages describe the code change only, with no AI attribution lines.

## Where things are

- Plugin manifests: `.claude-plugin/` (Claude Code), `.codex-plugin/` and `.agents/plugins/` (Codex), `gemini-extension.json` (Gemini CLI). All point at `skills/`. On release, bump `version` in all of them together; `test/manifests.test.mjs` fails if they disagree.

- `evals/seed/`: a small static app (OKLCH shadcn-named tokens, `PRODUCT.md`, `DESIGN.md`) for behaviour evals.
- `evals/briefs.md`, `evals/rubric.md`: how to run and score with/without-skill comparisons.
- `evals/fixtures/`: lint fixtures (`bad/`, `clean/`) and browser pages (`pages/bad.html`, `pages/site.html`).
- `docs/PLAN.md`: design decisions and status. Update its status section when you finish a milestone.

## Done means

1. `npm test` passes, with the output shown.
2. If skill text changed in a way that affects behaviour, run at least one eval brief or trigger test, or say that you did not.
