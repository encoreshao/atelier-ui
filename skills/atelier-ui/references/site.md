# Site route

Contents: which kind of site · measure · write · finish · reading the extraction (confidence labels, colour, type, spacing, radius and depth, motion, layout, components, dark mode, limits)

Measure what a live site actually renders, then write it down as a `DESIGN.md`. The script measures; you interpret. Never present a guess as a measurement.

## Which kind of site

Ask once if it is not clear from the request:

| The site is | Output | Brand assets |
|---|---|---|
| **Own**: the user's product, or one they have rights to | `DESIGN.md` at the repo root, from `templates/DESIGN.md` | Recorded as the product's own |
| **Reference**: someone else's site to learn from | `design-references/<domain>.md`, from `templates/REFERENCE.md` | Listed under "Brand assets: do not copy" |

For a reference site, capture structure (scale ratios, spacing rhythm, density, depth strategy, layout widths), not identity. Logo, wordmark, signature colors, custom typefaces, illustrations and copy belong to the site's owner. Never write a reference into the root `DESIGN.md`, and never wire its brand values into the user's tokens.

## Measure

```
node <skill>/scripts/extract-site.mjs <url> [up to 4 more urls] [--json]
```

- Pass 2 to 5 URLs of different page types (home, a product or docs page, pricing, a form). One page undercounts the system.
- Output: a summary, plus `report.json`, screenshots at 1440 and 390, and `DESIGN.draft.md` in `.atelier/extract/`. Open the screenshots; they are the check on every number.
- The draft is already in DESIGN.md format: measured colour roles, typography levels, spacing scale, radii, motion, component recipes with hover state, focus styles, and a copy-voice sample. Every section says how confident it is, and `<!-- write: -->` marks what needs judgment. Token tables trace each value: its contrast, the CSS variable that resolves to it, and where it was seen (words of text, share of fill area, borders, buttons). A second colour table lists frequent colours that have no token yet.
- Fresh browser profile: no cookies, no logins. Fixed cookie and consent overlays are hidden, never accepted; the notes say how many. A consent wall that blocks the page still skews the result: say so if the screenshots show one.
- Public `http(s)` URLs only, at most 5, no crawling. Do not use it on pages behind a login, and respect the site's terms.
- Exit 2 is a tool error (no Chrome, bad URL, page failed). Report it; do not write a DESIGN.md from nothing.

## Write

**Own site**
1. If a root `DESIGN.md` exists, do not overwrite it. Show a diff of what the extraction would change and ask, or run the evolve route ([evolve.md](evolve.md)).
2. Start from `DESIGN.draft.md`. Check each value against the screenshots, rename or merge tokens where the reading below says the raw count misleads, and replace every `<!-- write: -->` with real prose. Keep the confidence lines and the trace tables; fix a table row when you fix its value.
3. If the repo has token files (`globals.css`, `tailwind.config.*`, `tokens.css`), name the matching code token for each role in the Colors prose (`--primary`), set `token_files`, and compute `source_hash` with `node <skill>/scripts/check-memory.mjs --hash <token files>`. Remove `source_url` and `pages`.
4. If there are no token files yet, keep `source_url`; the measured values in the YAML are the system until code exists.
5. Run `check-memory.mjs`. Fix every finding except `site-extracted`, and `missing-file` for `PRODUCT.md` (the init route writes that: [init.md](init.md)).

**Reference site**
1. Write `design-references/<domain>.md` from the reference template, including the "Brand assets: do not copy" section and the date measured. Use the draft's numbers as evidence; never copy its colour values or component recipes into the user's tokens.
2. End with "What to borrow": three or fewer structural moves, each phrased so it fits the user's own tokens. The build route applies them.

## Finish

Report instead of the standard finish:

1. **Wrote**: the file path, and whether it is own or reference.
2. **Measured**: pages, widths, and the number of custom properties found.
3. **Confidence**: sections labelled *inferred* or *not measurable*, and why.
4. **Next**: for an own site, init for `PRODUCT.md`. For a reference, how to apply "What to borrow" in a build.

# Reading the extraction
Every count in `report.json` is how often a value appears in **computed styles** across visible elements. Frequency is evidence of a system, not proof. Check each conclusion against the screenshots.

### Confidence labels

Start each section with one label, on its own line, as `_Confidence: measured._` (headings stay exactly as the format names them):

- **measured**: the value comes straight from `customProperties` or a dominant computed value, and it agrees across pages.
- **inferred**: you derived it, for example a ratio from sizes, a base unit from a spacing list, or a role from usage.
- **not measurable**: the extraction cannot see it, for example states other than hover and focus, class-based dark mode, or anything behind a login. Say what would confirm it.

### Colour roles

1. Start from `customProperties`. Names like `--background`, `--primary`, `--muted-foreground` or `--color-brand-500` are the site's own vocabulary. Prefer them to raw counts.
2. Map to roles:
   - **Canvas**: `pageBackground`, then the top `colors.background`.
   - **Text**: the top `colors.text`.
   - **Muted text**: the second most common text colour with lower contrast.
   - **Border**: the top `colors.border`.
   - **Action**: the top `colors.accent`. Accent means a saturated colour on a button, link or input.
   - **Danger and success**: usually not visible on marketing pages, so mark them not measurable.
3. A palette with more than about 3 saturated hues on content is usually illustration or imagery, not system. Keep the one used on interactive elements.
4. Report contrast for text on canvas and muted text on canvas when you can compute it. Flag anything under 4.5:1.

### Type

- `type.h1` to `h4`, `body`, `button`, `nav`, `label` and `small` give family, size, weight and line-height for the first visible example of each role.
- **Scale ratio**: divide adjacent sizes (h1/h2, h2/h3, and so on). If the ratios cluster, for example around 1.25, state it as inferred. If they don't, list the sizes and say there is no consistent ratio.
- `fontsLoaded` lists webfonts actually used. A family in CSS but not loaded is a fallback.
- **Voice**: describe the pairing (geometric sans for UI, serif for display, and so on), not the brand name, when it is a reference site.

### Spacing

- `spacing` lists padding, margin and gap values by frequency. Look for a base, for example most values are multiples of 4 or 8. State the base and scale as inferred.
- Separate **item gap** (small values inside components) from **section gap** (the largest recurring values, usually 64 to 160px).
- Odd values that appear once or twice are content-driven. Ignore them.

### Radius and depth

- `radii`: the top one or two values are the system. `9999px` or `50%` means pills or avatars.
- `shadows`: none or one value means a border-led or tonal system. Several layered shadows mean an elevation scale. Name the strategy: borders, shadows or tonal layers.

### Motion

- `motion` gives durations and `easing` gives curves, from transitions and animations. Under 100ms is micro feedback; 150 to 300ms is UI; over 400ms is choreography.
- Hover and focus behaviour is not measured. Mark it not measurable, or describe it only from what a screenshot shows.

### Layout and breakpoints

- `layout.maxWidths`: the most common is the content container.
- `breakpoints` come from readable `@media` rules. `crossOriginSheets` greater than 0 means some stylesheets could not be read. Say the list may be incomplete.
- Compare the 1440 and 390 screenshots: navigation pattern, column collapse, type size change.

### Components

- `components.buttons`, `inputs` and `cards` give radius, padding, border, background and font for the first few found. Use them for the component notes, not as a full inventory.

### Dark mode

- `dark.supported` checks `prefers-color-scheme: dark` only. Many sites switch with a class or attribute (`.dark`, `[data-theme]`); those show as "no".
  - If the site has a theme toggle, or the custom properties include a dark set, write dark mode as **not measurable here**. Never write "no dark mode".
  - To capture it, the user can provide the dark variant's URL if one exists. Otherwise, describe the dark mode from screenshots the user supplies.

### Limits to state in the file

- One visit, a fresh profile and the default locale. A/B tests, personalisation, logged-in UI and consent banners change what renders.
- Computed styles show the result, not the intent. Two near-identical greys may be one token with opacity.
- Pages served to bots, or blocked from them, can differ from what users see. If the screenshots look broken or empty, say so and stop.
