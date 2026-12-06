---
name: atelier-ui
description: Makes AI-generated frontend UI look and work like a designer made it: builds, adjusts and audits pages in a real repo, keeps design decisions in root PRODUCT.md and DESIGN.md, and verifies results with a slop linter and a headless browser check. Also creates DESIGN.md from code or a live website URL, and evolves it from how the code actually uses tokens. Use when creating or redesigning pages, dashboards, tables, forms or landing pages (React, Next.js, Tailwind, shadcn, Rails ERB/ViewComponent); when asked to make UI bolder, quieter, simpler, more robust, responsive or polished; when auditing or critiquing UI quality or accessibility; when extracting a design system or style guide from a URL; or when creating, refreshing or improving PRODUCT.md and DESIGN.md.
---

# atelier-ui

Its job: make the UI an agent generates look and work like a designer made it. Building and improving pages is the core; the design memory (`PRODUCT.md`, `DESIGN.md`) exists to keep that output consistent.

One skill, several routes. Every route reads the project's design memory first and ends with verification. Load **one** reference for the route; load others only when that reference tells you to.

`<skill>` below means the folder this file lives in. Run scripts from the repo root with `node <skill>/scripts/<name>.mjs`.

## 1. Preflight (every route)

1. Run `node <skill>/scripts/check-memory.mjs`.
   - `memory ok`: read `PRODUCT.md` and `DESIGN.md` at the repo root. They override your taste and every default in these references. `DESIGN.md` is in the open DESIGN.md format: YAML tokens and component recipes to build from, then prose on how to use them.
   - `missing-file`: continue with the repo's token files and existing screens as the source of truth. Offer the init route once. Never create memory files unless the user asked for init.
   - `stale-design`: tell the user the token files changed since `DESIGN.md` was written. Trust the token files over `DESIGN.md` for values. Do not rewrite `DESIGN.md` unless asked.
2. Build, steer and audit only: name the **surface** (the page, component or flow) and its **mode**: Persuade, Operate, Read or Experience. Use the task's mode if stated, else the `PRODUCT.md` default, else infer it from the surface and say so. Modes are in [modes.md](references/modes.md).
3. State the scope in one line: which files you expect to touch. Change nothing outside it.

## 2. Route

| The user wants | Route | Reference |
|---|---|---|
| A new page, screen, component, or a redesign | build | [build.md](references/build.md) |
| Build from a reference image, mockup or site the user supplies | build, with composition | [build.md](references/build.md), then [composition.md](references/composition.md) |
| Adjust existing UI: bolder, quieter, distill/simplify, harden, adapt/responsive, polish | steer | [steer.md](references/steer.md) |
| Audit, critique, review a PR's UI, "what's wrong with this page" | audit | [audit.md](references/audit.md) |
| Tokens, theming, dark mode, Tailwind v3/v4 or shadcn wiring | tokens | [tokens.md](references/tokens.md) |
| Create `PRODUCT.md` / `DESIGN.md` from existing code, or a quick refresh of a stale `DESIGN.md` | init | [init.md](references/init.md) |
| `DESIGN.md` from a live URL, or capture a reference site's structure | site | [site.md](references/site.md) |
| Improve or clean up `DESIGN.md` from usage, queued proposals and waivers | evolve | [evolve.md](references/evolve.md) |

Shared references, loaded when a route asks: [modes.md](references/modes.md) (mode defaults and craft), [anti-slop.md](references/anti-slop.md) (defaults to avoid and when they are earned back), [patterns.md](references/patterns.md) (tables, filters, charts, dense forms, landing structures), [directions.md](references/directions.md) (domain starting points, type voices, named styles), [composition.md](references/composition.md) (hero archetypes, building from a reference image, imagery).

If a request spans routes (for example "build a settings page and audit it"), run them in sequence, build first.

## 3. Tools

| Script | Use | Exit |
|---|---|---|
| `check-memory.mjs [--json]` | `PRODUCT.md` / `DESIGN.md` schema, staleness, token references, component contrast, section order. Read-only. | 0 ok, 1 findings |
| `check-memory.mjs --hash <token files>` | Value for `source_hash` when writing `DESIGN.md`. | 0 |
| `lint-slop.mjs [paths] [--json]` | Source lint for slop tells and a11y regressions. Pass the files you touched. | 0 clean, 1 findings |
| `verify-browser.mjs <http://localhost:PORT/path> [--json]` | Headless Chrome: screenshots at 320/390/768/1440, overflow, console, tab walk and focus, contrast, dark, reduced motion, 200% text. Localhost only. | 0 clean, 1 findings |
| `extract-site.mjs <url> [more urls] [--json]` | Site route: measures a live site (colours, type, spacing, radius, shadows, motion, hover and focus states, copy voice) and writes `DESIGN.draft.md`. Public URLs only, at most 5. | 0 ok |
| `scan-usage.mjs [--json]` | Evolve route: used, unused and undefined tokens; repeated raw values. | 0 ok, 1 findings |
| `stop-gate.mjs` | Optional Claude Code Stop hook (see README). | 2 blocks |

Exit 2 from any script is a tool error: report it, do not treat it as clean.

Linter findings are leads. Confirm each one in context before acting on it. Suppress an intended one with `atelier-ignore <rule-id>` in a comment on the same or previous line, or with a waiver in `.atelier/waivers.json`: `[{"rule": "...", "path": "glob", "reason": "..."}]`. Every waiver needs a reason.

## 4. Rules for every route

- Reuse before writing: the project's components (`components.json` aliases, `components/ui`, partials, ViewComponents) and its tokens. No second palette, radius scale or icon set.
- Use the project's real token names (`bg-background`, `--primary`). Never raw hex or one-off arbitrary values in markup.
- Touch only the surface in scope. Report drift you notice elsewhere; don't fix it.
- Copy is part of the design. No invented customers, reviews, logos or figures presented as real. Follow `PRODUCT.md` tone and banned phrases.
- Done means verified. Run `lint-slop` on the touched files and `verify-browser` on the running page. If there is no dev server or browser, say so and list what stayed unverified. Never say "verified" for a check you did not run.

## 5. Finish

End every route with this report, in this order:

1. **Changed**: files, and one line on what each change does.
2. **Reused**: components and tokens used; anything added to the theme.
3. **Verified**: each check run and its result (lint, widths rendered, keyboard, console, contrast, dark, reduced motion).
4. **Open**: findings left, waivers added (with reasons), what was not verified and why.

Then, for build and steer only: if the task introduced a new raw value or token, used the same ad-hoc pattern in 2+ places, added a waiver, or overrode `DESIGN.md`, append one entry to `.atelier/design-proposals.md`. Create the file if needed, and never edit `DESIGN.md` for it. Use this shape:

```
## YYYY-MM-DD <surface>
- kind: new-token | repeated-pattern | waiver | override
- what: <the value or pattern>
- where: <file:line, ...>
- why: <what DESIGN.md lacked>
```

The evolve route reviews these on demand. Skip the entry when nothing qualifies.
