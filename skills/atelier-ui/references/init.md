# Init route

Contents: write rules · decide the job · create PRODUCT.md · extract DESIGN.md · create DESIGN.md (new product) · refresh a stale DESIGN.md · finish

Creates or refreshes the design memory: root `PRODUCT.md` and `DESIGN.md`. Templates are in `<skill>/templates/`.

## Write rules

- **Never overwrite** an existing `PRODUCT.md` or `DESIGN.md`. To change one, show the diff and ask before writing.
- Create files only because the user asked for init (or accepted the offer from preflight).
- Facts come from the repo or the user. Mark anything you inferred with `(assumed)` so the user can correct it.
- `.atelier/` holds working state only (`waivers.json`, `state.json`, `verify/`). Suggest adding `.atelier/state.json`, `.atelier/verify/` and `.atelier/open-findings.md` to `.gitignore`; `waivers.json` is meant to be committed.

## Decide the job

| Situation | Job |
|---|---|
| No `PRODUCT.md` | Create PRODUCT.md |
| UI exists, no `DESIGN.md` | Extract DESIGN.md |
| Empty repo or new product | Create DESIGN.md (new product) |
| The product's site is live but the code is elsewhere | Site route: [site.md](site.md) |
| `check-memory` reports `stale-design` | Refresh |

## Create PRODUCT.md

Copy `templates/PRODUCT.md`. Fill it from the README, existing copy, routes and package metadata first. Then ask the user only for what the repo cannot answer, at most five questions in one message, typically: audience, primary jobs, default surface mode, anti-references, density. Default surface mode must be one of Persuade, Operate, Read, Experience.

## Extract DESIGN.md (existing UI)

1. **Inventory** token sources: `tailwind.config.*`, `@theme`, `:root`, `.dark`, SCSS variables, `components.json`, `components/ui/`. These become `token_files`.
2. **Measure** what is used: count distinct colors, font sizes, radii, spacing and shadows (grep hex, `rounded-*`, `text-*`, arbitrary `[...]` values, inline styles). Frequent values are the system; rare ones are drift.
3. **Map roles to real token names.** Under Roles, write `role: \`--token\`` using the names in `token_files` (for shadcn: `--background`, `--foreground`, `--primary`, `--muted`, `--border`, `--ring`, `--radius`). Cite tokens; do not copy hex values into `DESIGN.md`.
4. **Explore the domain:** name three defaults this product rejects (with the reason) and its signature element, if it has one. If it has none yet, write `none yet` rather than inventing one.
5. **Hash:** `node <skill>/scripts/check-memory.mjs --hash <token files...>`, written into `source_hash`, with today's date in `generated_at`.
6. **Show** the full file to the user and write it only after they agree.
7. **Drift report:** list one-off values, duplicate components and hard-coded colors, ranked by frequency. Do not fix them during init.

Do not invent a new look while extracting.

## Create DESIGN.md (new product)

Run the build route's steps 2 to 4 ([build.md](build.md)) at the level of the whole product: brief, three rejected defaults, a token plan. Start from the product's domain, type voice and any named style in [directions.md](directions.md), and argue with them. Write the tokens into the theme file first, then `DESIGN.md` citing them, then hash.

## Refresh a stale DESIGN.md

For more than a token diff (usage counts, queued proposals, waivers), use the evolve route: [evolve.md](evolve.md). For a quick refresh:

1. Show what changed in `token_files` (`git diff` on them, or describe the difference if there is no history).
2. Propose the matching `DESIGN.md` edits as a diff. Ask.
3. After approval, apply them and rewrite `source_hash` and `generated_at`.

## Finish

Run `check-memory.mjs` again; it must print `memory ok`. Report which files were created or changed, and which fields are `(assumed)`.
